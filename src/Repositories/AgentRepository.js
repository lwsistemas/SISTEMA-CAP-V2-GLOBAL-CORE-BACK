import { models } from '../database/index.js';
import { Op } from 'sequelize';

/**
 * Repository para operações de Agents
 */
class AgentRepository {
  /**
   * Listar todos os agentes com paginação e filtros
   */
  async findAll({ page = 1, limit = 10, status, teamId, search, hierarchyContext } = {}) {
    const offset = (page - 1) * limit;

    const where = {};
    const userWhere = {};

    // Filtro por status do perfil de agente
    if (status) {
      where.status = status;
    }

    // Filtro por time
    if (teamId) {
      where.team_id = teamId;
    }

    // Filtros hierárquicos
    if (hierarchyContext && !hierarchyContext.canAccessAll) {
      if (hierarchyContext.level === 'manager' && hierarchyContext.teamIds.length > 0) {
        where.team_id = { [Op.in]: hierarchyContext.teamIds };
      } else if (hierarchyContext.level === 'agent') {
        where.user_id = hierarchyContext.userId;
      }
    }

    // Busca por nome, email ou código do agente
    if (search) {
      const searchConditions = [
        { agent_code: { [Op.like]: `%${search}%` } },
        { department: { [Op.like]: `%${search}%` } },
        { position: { [Op.like]: `%${search}%` } }
      ];

      // Buscar também no nome e email do usuário
      userWhere[Op.or] = [
        { full_name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } }
      ];
    }

    const { rows: agents, count: total } = await models.AgentProfile.findAndCountAll({
      where,
      include: [
        {
          model: models.User,
          as: 'user',
          where: Object.keys(userWhere).length > 0 ? userWhere : undefined,
          attributes: ['id', 'full_name', 'email', 'phone', 'status'],
          include: [
            {
              model: models.Role,
              as: 'roles',
              through: { attributes: [] },
              attributes: ['id', 'name', 'slug']
            }
          ]
        },
        {
          model: models.Team,
          as: 'team',
          required: false,
          attributes: ['id', 'name', 'status']
        },
        {
          model: models.User,
          as: 'supervisor',
          required: false,
          attributes: ['id', 'full_name', 'email']
        }
      ],
      limit: parseInt(limit),
      offset,
      distinct: true,
      order: [['created_at', 'DESC']]
    });

    return {
      agents,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Buscar agente por ID
   */
  async findById(id, hierarchyContext = null) {
    const where = { id };

    // Filtros hierárquicos
    if (hierarchyContext && !hierarchyContext.canAccessAll) {
      if (hierarchyContext.level === 'manager' && hierarchyContext.teamIds.length > 0) {
        where.team_id = { [Op.in]: hierarchyContext.teamIds };
      } else if (hierarchyContext.level === 'agent') {
        where.user_id = hierarchyContext.userId;
      }
    }

    return await models.AgentProfile.findOne({
      where,
      include: [
        {
          model: models.User,
          as: 'user',
          attributes: { exclude: ['cpf', 'rg', 'rg_issuer', 'rg_state', 'mother_name', 'father_name'] },
          include: [
            {
              model: models.Role,
              as: 'roles',
              through: { attributes: [] },
              attributes: ['id', 'name', 'slug']
            }
          ]
        },
        {
          model: models.Team,
          as: 'team',
          required: false,
          include: [
            {
              model: models.User,
              as: 'manager',
              attributes: ['id', 'full_name', 'email']
            }
          ]
        },
        {
          model: models.User,
          as: 'supervisor',
          required: false,
          attributes: ['id', 'full_name', 'email']
        }
      ]
    });
  }

  /**
   * Buscar agente por user_id
   */
  async findByUserId(userId) {
    return await models.AgentProfile.findOne({
      where: { user_id: userId },
      include: [
        {
          model: models.User,
          as: 'user',
          attributes: { exclude: ['cpf', 'rg', 'rg_issuer', 'rg_state'] }
        },
        {
          model: models.Team,
          as: 'team',
          required: false
        }
      ]
    });
  }

  /**
   * Buscar agentes de um time específico
   */
  async findByTeamId(teamId) {
    return await models.AgentProfile.findAll({
      where: { team_id: teamId },
      include: [
        {
          model: models.User,
          as: 'user',
          attributes: ['id', 'full_name', 'email', 'phone', 'status']
        }
      ],
      order: [['agent_code', 'ASC']]
    });
  }

  /**
   * Criar novo perfil de agente
   */
  async create(agentData) {
    return await models.AgentProfile.create(agentData);
  }

  /**
   * Atualizar perfil de agente
   */
  async update(id, agentData, hierarchyContext = null) {
    const where = { id };

    // Filtros hierárquicos para managers
    if (hierarchyContext && !hierarchyContext.canAccessAll) {
      if (hierarchyContext.level === 'manager' && hierarchyContext.teamIds.length > 0) {
        where.team_id = { [Op.in]: hierarchyContext.teamIds };
      }
    }

    const [updated] = await models.AgentProfile.update(agentData, { where });

    if (updated) {
      return await this.findById(id, hierarchyContext);
    }

    return null;
  }

  /**
   * Deletar perfil de agente (soft delete)
   */
  async delete(id, hierarchyContext = null) {
    const where = { id };

    // Filtros hierárquicos para managers
    if (hierarchyContext && !hierarchyContext.canAccessAll) {
      if (hierarchyContext.level === 'manager' && hierarchyContext.teamIds.length > 0) {
        where.team_id = { [Op.in]: hierarchyContext.teamIds };
      }
    }

    return await models.AgentProfile.destroy({ where });
  }

  /**
   * Estatísticas de um agente
   */
  async getAgentStats(agentId, hierarchyContext = null) {
    const agent = await this.findById(agentId, hierarchyContext);

    if (!agent) {
      return null;
    }

    // TODO: Implementar contagem de clientes quando o relacionamento estiver pronto
    const clientsCount = 0;
    const activeClientsCount = 0;

    return {
      agent_id: agentId,
      agent_code: agent.agent_code,
      user: {
        id: agent.user.id,
        full_name: agent.user.full_name,
        email: agent.user.email
      },
      team: agent.team ? {
        id: agent.team.id,
        name: agent.team.name
      } : null,
      status: agent.status,
      hire_date: agent.hire_date,
      clients: {
        total: clientsCount,
        active: activeClientsCount
      },
      performance: {
        commission_rate: agent.commission_rate,
        salary: agent.salary
      }
    };
  }

  /**
   * Atribuir agente a um time
   */
  async assignToTeam(agentId, teamId, hierarchyContext = null) {
    return await this.update(agentId, { team_id: teamId }, hierarchyContext);
  }

  /**
   * Remover agente de um time
   */
  async removeFromTeam(agentId, hierarchyContext = null) {
    return await this.update(agentId, { team_id: null }, hierarchyContext);
  }

  /**
   * Contar agentes por status
   */
  async countByStatus(hierarchyContext = null) {
    const where = {};

    // Filtros hierárquicos
    if (hierarchyContext && !hierarchyContext.canAccessAll) {
      if (hierarchyContext.level === 'manager' && hierarchyContext.teamIds.length > 0) {
        where.team_id = { [Op.in]: hierarchyContext.teamIds };
      } else if (hierarchyContext.level === 'agent') {
        where.user_id = hierarchyContext.userId;
      }
    }

    const counts = await models.AgentProfile.findAll({
      where,
      attributes: [
        'status',
        [models.sequelize.fn('COUNT', models.sequelize.col('id')), 'count']
      ],
      group: ['status'],
      raw: true
    });

    return counts.reduce((acc, item) => {
      acc[item.status] = parseInt(item.count);
      return acc;
    }, {});
  }
}

export default new AgentRepository();
