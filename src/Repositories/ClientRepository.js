import { Op } from 'sequelize';
import Client from '../Model/ClientModel.js';
import { NotFoundError } from '../exceptions/ApiError.js';
import { models } from '../database/index.js';

export class ClientRepository {
  /**
   * Buscar todos com filtros avançados
   */
  async findAll({ page = 1, limit = 10, filters = {}, hierarchyContext = {} }) {
    const offset = (page - 1) * limit;
    const where = {};

    // Filtros de hierarquia (Admin, Manager, Agent)
    if (hierarchyContext?.level === 'agent' && hierarchyContext.userId) {
      where.assigned_agent_id = hierarchyContext.userId;
    } else if (hierarchyContext?.level === 'manager' && hierarchyContext.teamIds?.length > 0) {
      // Manager vê clientes de todos os agentes do seu time
      const agentIds = await models.User.findAll({
        attributes: ['id'],
        include: [
          {
            association: 'agent_profile',
            where: { team_id: { [Op.in]: hierarchyContext.teamIds } },
            attributes: []
          }
        ]
      });
      where.assigned_agent_id = { [Op.in]: agentIds.map(u => u.id) };
    }

    // Filtro por status
    if (filters.status) {
      where.status = filters.status;
    }

    // Filtro por tipo de cliente
    if (filters.client_type) {
      where.client_type = filters.client_type;
    }

    // Filtro por agente atribuído
    if (filters.assigned_agent_id) {
      where.assigned_agent_id = filters.assigned_agent_id;
    }

    // Filtro por fonte
    if (filters.source) {
      where.source = filters.source;
    }

    // Filtro por segmento
    if (filters.segment) {
      where.segment = filters.segment;
    }

    // Busca por texto (nome, email, CPF, CNPJ)
    if (filters.search) {
      where[Op.or] = [
        { full_name: { [Op.like]: `%${filters.search}%` } },
        { company_name: { [Op.like]: `%${filters.search}%` } },
        { email: { [Op.like]: `%${filters.search}%` } },
        { cpf: { [Op.like]: `%${filters.search}%` } },
        { cnpj: { [Op.like]: `%${filters.search}%` } }
      ];
    }

    // Filtro por período de criação
    if (filters.created_from || filters.created_to) {
      where.created_at = {};
      if (filters.created_from) {
        where.created_at[Op.gte] = new Date(filters.created_from);
      }
      if (filters.created_to) {
        where.created_at[Op.lte] = new Date(filters.created_to);
      }
    }

    const { rows, count } = await Client.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']],
      include: [
        {
          association: 'assigned_agent',
          attributes: ['id', 'full_name', 'email'],
          required: false
        },
        {
          association: 'score',
          attributes: ['health_score', 'engagement_score', 'satisfaction_score', 'churn_risk', 'nps_score'],
          required: false
        }
      ]
    });

    return {
      clients: rows,
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit)
    };
  }

  /**
   * Buscar por ID com detalhes completos
   */
  async findById(id) {
    const client = await Client.findByPk(id, {
      include: [
        {
          association: 'assigned_agent',
          attributes: ['id', 'full_name', 'email', 'phone']
        },
        {
          association: 'score',
          required: false
        },
        {
          association: 'journey',
          limit: 10,
          order: [['created_at', 'DESC']],
          required: false
        },
        {
          association: 'interactions',
          limit: 5,
          order: [['created_at', 'DESC']],
          required: false
        }
      ]
    });

    if (!client) {
      throw new NotFoundError('Cliente não encontrado');
    }

    return client;
  }

  /**
   * Buscar por email
   */
  async findByEmail(email) {
    return Client.findOne({ where: { email } });
  }

  /**
   * Buscar por CPF
   */
  async findByCPF(cpf) {
    return Client.findOne({ where: { cpf } });
  }

  /**
   * Buscar por CNPJ
   */
  async findByCNPJ(cnpj) {
    return Client.findOne({ where: { cnpj } });
  }

  /**
   * Criar cliente
   */
  async create(clientData) {
    return Client.create(clientData);
  }

  /**
   * Atualizar cliente
   */
  async update(id, clientData) {
    const client = await this.findById(id);
    return client.update(clientData);
  }

  /**
   * Deletar cliente (soft delete)
   */
  async delete(id) {
    const client = await this.findById(id);
    return client.destroy();
  }

  /**
   * Atualizar status
   */
  async updateStatus(id, status) {
    const client = await this.findById(id);
    return client.update({ status });
  }

  /**
   * Atribuir agente
   */
  async assignAgent(id, agentId) {
    const client = await this.findById(id);
    return client.update({ assigned_agent_id: agentId });
  }

  /**
   * Contar clientes por status
   */
  async countByStatus(status, hierarchyContext = {}) {
    const where = { status };

    // Aplicar filtros de hierarquia
    if (hierarchyContext?.level === 'agent' && hierarchyContext.userId) {
      where.assigned_agent_id = hierarchyContext.userId;
    } else if (hierarchyContext?.level === 'manager' && hierarchyContext.teamIds?.length > 0) {
      const agentIds = await models.User.findAll({
        attributes: ['id'],
        include: [
          {
            association: 'agent_profile',
            where: { team_id: { [Op.in]: hierarchyContext.teamIds } },
            attributes: []
          }
        ]
      });
      where.assigned_agent_id = { [Op.in]: agentIds.map(u => u.id) };
    }

    return Client.count({ where });
  }

  /**
   * Buscar clientes sem agente atribuído
   */
  async findUnassigned({ page = 1, limit = 10 }) {
    const offset = (page - 1) * limit;

    const { rows, count } = await Client.findAndCountAll({
      where: {
        assigned_agent_id: null,
        status: { [Op.in]: ['lead', 'prospect', 'negotiation'] }
      },
      limit,
      offset,
      order: [['created_at', 'DESC']]
    });

    return {
      clients: rows,
      total: count,
      page,
      limit
    };
  }

  /**
   * Estatísticas gerais
   */
  async getStats(hierarchyContext = {}) {
    const where = {};

    // Aplicar filtros de hierarquia
    if (hierarchyContext?.level === 'agent' && hierarchyContext.userId) {
      where.assigned_agent_id = hierarchyContext.userId;
    } else if (hierarchyContext?.level === 'manager' && hierarchyContext.teamIds?.length > 0) {
      const agentIds = await models.User.findAll({
        attributes: ['id'],
        include: [
          {
            association: 'agent_profile',
            where: { team_id: { [Op.in]: hierarchyContext.teamIds } },
            attributes: []
          }
        ]
      });
      where.assigned_agent_id = { [Op.in]: agentIds.map(u => u.id) };
    }

    const [
      total,
      leads,
      prospects,
      customers,
      active,
      churned,
      unassigned
    ] = await Promise.all([
      Client.count({ where }),
      Client.count({ where: { ...where, status: 'lead' } }),
      Client.count({ where: { ...where, status: 'prospect' } }),
      Client.count({ where: { ...where, status: 'customer' } }),
      Client.count({ where: { ...where, status: 'active' } }),
      Client.count({ where: { ...where, status: 'churned' } }),
      Client.count({ where: { ...where, assigned_agent_id: null } })
    ]);

    return {
      total,
      byStatus: {
        leads,
        prospects,
        customers,
        active,
        churned
      },
      unassigned
    };
  }
}

export default new ClientRepository();
