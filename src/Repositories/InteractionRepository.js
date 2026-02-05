import { models } from '../database/index.js';
import { Op } from 'sequelize';

const { ClientInteraction, Client, User } = models;

class InteractionRepository {
  /**
   * Criar nova interação
   */
  async create(data) {
    return await ClientInteraction.create(data);
  }

  /**
   * Buscar interação por ID
   */
  async findById(id, options = {}) {
    const include = [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'full_name', 'email'],
      },
    ];

    if (options.includeClient) {
      include.push({
        model: Client,
        as: 'client',
        attributes: ['id', 'full_name', 'email', 'phone', 'status'],
      });
    }

    return await ClientInteraction.findByPk(id, { include });
  }

  /**
   * Listar interações de um cliente
   * Com controle de privacidade: agente vê só suas, manager vê do time, admin vê tudo
   */
  async findByClient(clientId, userId, userRole, options = {}) {
    const { limit = 50, offset = 0, type, startDate, endDate } = options;

    const where = { client_id: clientId };

    // Filtrar por tipo
    if (type) {
      where.type = type;
    }

    // Filtrar por data
    if (startDate || endDate) {
      where.created_at = {};
      if (startDate) where.created_at[Op.gte] = startDate;
      if (endDate) where.created_at[Op.lte] = endDate;
    }

    // Controle de privacidade
    if (userRole === 'agent') {
      // Agente vê apenas interações dele OU interações públicas
      where[Op.or] = [{ user_id: userId }, { is_private: false }];
    } else if (userRole === 'manager') {
      // Manager vê interações do time dele (implementar depois)
      // Por enquanto, vê tudo não privado
      where[Op.or] = [{ is_private: false }];
    }
    // Admin vê tudo (sem filtro adicional)

    return await ClientInteraction.findAll({
      where,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'full_name', 'email'],
        },
      ],
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });
  }

  /**
   * Contar interações de um cliente
   */
  async countByClient(clientId, userId, userRole, filters = {}) {
    const where = { client_id: clientId };

    // Filtrar por tipo
    if (filters.type) {
      where.type = filters.type;
    }

    // Controle de privacidade
    if (userRole === 'agent') {
      where[Op.or] = [{ user_id: userId }, { is_private: false }];
    } else if (userRole === 'manager') {
      where[Op.or] = [{ is_private: false }];
    }

    return await ClientInteraction.count({ where });
  }

  /**
   * Buscar tarefas pendentes (follow-ups)
   */
  async findPendingFollowups(userId, userRole, options = {}) {
    const { limit = 20, offset = 0 } = options;

    const where = {
      next_followup_at: {
        [Op.lte]: new Date(),
        [Op.not]: null,
      },
      completed_at: null,
    };

    // Agente vê apenas suas tarefas
    if (userRole === 'agent') {
      where.user_id = userId;
    }
    // Manager vê tarefas do time (implementar depois)
    // Admin vê tudo

    return await ClientInteraction.findAll({
      where,
      include: [
        {
          model: Client,
          as: 'client',
          attributes: ['id', 'full_name', 'email', 'phone', 'status'],
        },
        {
          model: User,
          as: 'user',
          attributes: ['id', 'full_name', 'email'],
        },
      ],
      order: [['next_followup_at', 'ASC']],
      limit,
      offset,
    });
  }

  /**
   * Buscar agenda (compromissos futuros)
   */
  async findScheduled(userId, userRole, options = {}) {
    const { limit = 50, offset = 0, startDate, endDate } = options;

    const where = {
      scheduled_at: {
        [Op.not]: null,
      },
      type: {
        [Op.in]: ['meeting', 'call'],
      },
    };

    // Filtrar por data
    if (startDate) {
      where.scheduled_at[Op.gte] = startDate;
    }
    if (endDate) {
      where.scheduled_at[Op.lte] = endDate;
    }

    // Agente vê apenas sua agenda
    if (userRole === 'agent') {
      where.user_id = userId;
    }

    return await ClientInteraction.findAll({
      where,
      include: [
        {
          model: Client,
          as: 'client',
          attributes: ['id', 'full_name', 'email', 'phone', 'status'],
        },
        {
          model: User,
          as: 'user',
          attributes: ['id', 'full_name', 'email'],
        },
      ],
      order: [['scheduled_at', 'ASC']],
      limit,
      offset,
    });
  }

  /**
   * Atualizar interação
   */
  async update(id, data) {
    const interaction = await ClientInteraction.findByPk(id);
    if (!interaction) return null;

    await interaction.update(data);
    return interaction;
  }

  /**
   * Marcar como concluída
   */
  async markAsCompleted(id, userId) {
    const interaction = await ClientInteraction.findByPk(id);

    if (!interaction) {
      throw new Error('ClientInteraction not found');
    }

    // Verificar se o usuário pode marcar como concluída (deve ser o dono)
    if (interaction.user_id !== userId) {
      throw new Error('Unauthorized: You can only complete your own tasks');
    }

    interaction.completed_at = new Date();
    await interaction.save();

    return interaction;
  }

  /**
   * Deletar interação (soft delete)
   */
  async delete(id) {
    const interaction = await ClientInteraction.findByPk(id);
    if (!interaction) return null;

    await interaction.destroy();
    return true;
  }

  /**
   * Buscar jornada completa do cliente
   */
  async findClientJourney(clientId, userId, userRole) {
    const where = { client_id: clientId };

    // Controle de privacidade
    if (userRole === 'agent') {
      where[Op.or] = [{ user_id: userId }, { is_private: false }];
    } else if (userRole === 'manager') {
      where[Op.or] = [{ is_private: false }];
    }

    return await ClientInteraction.findAll({
      where,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'full_name', 'email'],
        },
      ],
      order: [['created_at', 'ASC']], // Ordem cronológica
    });
  }

  /**
   * Listar todas as interações com filtros
   */
  async findAll(userId, userRole, options = {}) {
    const {
      limit = 50,
      offset = 0,
      type,
      client_id,
      user_id,
      startDate,
      endDate
    } = options;

    const where = {};

    // Filtrar por tipo
    if (type) {
      where.type = type;
    }

    // Filtrar por cliente
    if (client_id) {
      where.client_id = client_id;
    }

    // Filtrar por agente (diferente do filtro hierárquico)
    if (user_id) {
      where.user_id = user_id;
    }

    // Filtrar por data
    if (startDate || endDate) {
      where.created_at = {};
      if (startDate) where.created_at[Op.gte] = startDate;
      if (endDate) where.created_at[Op.lte] = endDate;
    }

    // Controle de privacidade hierárquico
    if (userRole === 'agent') {
      // Agente vê apenas suas interações OU interações públicas
      where[Op.or] = [{ user_id: userId }, { is_private: false }];
    } else if (userRole === 'manager') {
      // Manager vê interações não privadas (implementar filtro de time depois)
      where[Op.or] = [{ is_private: false }];
    }
    // Admin vê tudo (sem filtro adicional)

    return await ClientInteraction.findAll({
      where,
      include: [
        {
          model: Client,
          as: 'client',
          attributes: ['id', 'full_name', 'email', 'phone', 'status'],
        },
        {
          model: User,
          as: 'user',
          attributes: ['id', 'full_name', 'email'],
        },
      ],
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });
  }

  /**
   * Contar todas as interações com filtros
   */
  async countAll(userId, userRole, filters = {}) {
    const where = {};

    if (filters.type) {
      where.type = filters.type;
    }

    if (filters.client_id) {
      where.client_id = filters.client_id;
    }

    if (filters.user_id) {
      where.user_id = filters.user_id;
    }

    if (filters.startDate || filters.endDate) {
      where.created_at = {};
      if (filters.startDate) where.created_at[Op.gte] = filters.startDate;
      if (filters.endDate) where.created_at[Op.lte] = filters.endDate;
    }

    // Controle de privacidade hierárquico
    if (userRole === 'agent') {
      where[Op.or] = [{ user_id: userId }, { is_private: false }];
    } else if (userRole === 'manager') {
      where[Op.or] = [{ is_private: false }];
    }

    return await ClientInteraction.count({ where });
  }

  /**
   * Estatísticas de interações
   */
  async getStats(userId, userRole, filters = {}) {
    const where = {};

    // Filtrar por período
    if (filters.startDate || filters.endDate) {
      where.created_at = {};
      if (filters.startDate) where.created_at[Op.gte] = filters.startDate;
      if (filters.endDate) where.created_at[Op.lte] = filters.endDate;
    }

    // Controle de privacidade
    if (userRole === 'agent') {
      where.user_id = userId;
    }

    // Contar por tipo
    const byType = await ClientInteraction.findAll({
      where,
      attributes: ['type', [models.sequelize.fn('COUNT', models.sequelize.col('id')), 'count']],
      group: ['type'],
      raw: true,
    });

    // Contar por resultado
    const byOutcome = await ClientInteraction.findAll({
      where: { ...where, outcome: { [Op.not]: null } },
      attributes: ['outcome', [models.sequelize.fn('COUNT', models.sequelize.col('id')), 'count']],
      group: ['outcome'],
      raw: true,
    });

    return {
      by_type: byType,
      by_outcome: byOutcome,
    };
  }
}

export default new InteractionRepository();
