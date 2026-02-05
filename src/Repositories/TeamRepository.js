import { models } from '../database/index.js';
import { Op } from 'sequelize';

export class TeamRepository {
  /**
   * Buscar todos os times com filtros
   */
  async findAll(filters = {}, pagination = {}, hierarchyContext = null) {
    const { page = 1, limit = 10, status } = { ...filters, ...pagination };
    const offset = (page - 1) * limit;

    const where = {};
    if (status) where.status = status;

    // Aplicar filtros hierárquicos
    if (hierarchyContext && !hierarchyContext.canAccessAll) {
      // Manager: só vê seus times
      if (hierarchyContext.level === 'manager' && hierarchyContext.teamIds.length > 0) {
        where.id = { [Op.in]: hierarchyContext.teamIds };
      }
      // Agent: não vê times (ou só o próprio time)
      else if (hierarchyContext.level === 'agent') {
        if (hierarchyContext.teamIds.length > 0) {
          where.id = { [Op.in]: hierarchyContext.teamIds };
        } else {
          where.id = -1; // Nenhum time
        }
      }
    }

    const { rows: teams, count: total } = await models.Team.findAndCountAll({
      where,
      include: [
        {
          model: models.User,
          as: 'manager',
          attributes: ['id', 'full_name', 'email', 'phone'],
        },
        {
          model: models.AgentProfile,
          as: 'agents',
          include: [
            {
              model: models.User,
              as: 'user',
              attributes: ['id', 'full_name', 'email', 'phone'],
            },
          ],
        },
      ],
      limit,
      offset,
      order: [['created_at', 'DESC']],
    });

    return { teams, total, page, limit };
  }

  /**
   * Buscar time por ID
   */
  async findById(id) {
    return await models.Team.findByPk(id, {
      include: [
        {
          model: models.User,
          as: 'manager',
          attributes: ['id', 'full_name', 'email', 'phone'],
        },
        {
          model: models.AgentProfile,
          as: 'agents',
          include: [
            {
              model: models.User,
              as: 'user',
              attributes: ['id', 'full_name', 'email', 'phone', 'status'],
            },
          ],
        },
      ],
    });
  }

  /**
   * Criar time
   */
  async create(data) {
    return await models.Team.create(data);
  }

  /**
   * Atualizar time
   */
  async update(id, data) {
    const team = await models.Team.findByPk(id);
    if (!team) return null;

    await team.update(data);
    return team;
  }

  /**
   * Deletar time (soft delete)
   */
  async delete(id) {
    const team = await models.Team.findByPk(id);
    if (!team) return null;

    await team.destroy();
    return true;
  }

  /**
   * Buscar times por gerente
   */
  async findByManager(managerId) {
    return await models.Team.findAll({
      where: { manager_id: managerId },
      include: [
        {
          model: models.AgentProfile,
          as: 'agents',
          include: [
            {
              model: models.User,
              as: 'user',
              attributes: ['id', 'full_name', 'email'],
            },
          ],
        },
      ],
    });
  }

  /**
   * Buscar estatísticas do time
   */
  async getTeamStats(id) {
    const team = await this.findById(id);
    if (!team) return null;

    const agentsCount = team.agents?.length || 0;
    const activeAgents = team.agents?.filter(a => a.user?.status === 'active').length || 0;

    return {
      id: team.id,
      name: team.name,
      manager: team.manager,
      target_monthly: team.target_monthly,
      agents_count: agentsCount,
      active_agents: activeAgents,
      metadata: team.metadata,
    };
  }
}

export default new TeamRepository();
