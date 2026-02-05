import { models } from '../database/index.js';
import { Op } from 'sequelize';

/**
 * Repository para operações de Managers
 * Managers são usuários com role 'manager' que gerenciam times
 */
class ManagerRepository {
  /**
   * Listar todos os managers com paginação e filtros
   */
  async findAll({ page = 1, limit = 10, status, search } = {}) {
    const offset = (page - 1) * limit;

    const where = {};

    // Filtro por status do usuário
    if (status) {
      where.status = status;
    }

    // Busca por nome ou email
    if (search) {
      where[Op.or] = [
        { full_name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } }
      ];
    }

    const { rows: managers, count: total } = await models.User.findAndCountAll({
      where,
      include: [
        {
          model: models.Role,
          as: 'roles',
          where: { name: 'manager' },
          through: { attributes: [] },
          attributes: ['id', 'name', 'slug']
        },
        {
          model: models.Team,
          as: 'managedTeams',
          required: false,
          attributes: ['id', 'name', 'status', 'target_monthly']
        }
      ],
      attributes: {
        exclude: ['cpf', 'rg', 'rg_issuer', 'rg_state', 'mother_name', 'father_name']
      },
      limit: parseInt(limit),
      offset,
      distinct: true,
      order: [['created_at', 'DESC']]
    });

    return {
      managers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Buscar manager por ID
   */
  async findById(id) {
    return await models.User.findOne({
      where: { id },
      include: [
        {
          model: models.Role,
          as: 'roles',
          where: { name: 'manager' },
          through: { attributes: [] },
          attributes: ['id', 'name', 'slug']
        },
        {
          model: models.Team,
          as: 'managedTeams',
          required: false,
          include: [
            {
              model: models.AgentProfile,
              as: 'agents',
              include: [
                {
                  model: models.User,
                  as: 'user',
                  attributes: ['id', 'full_name', 'email', 'phone', 'status']
                }
              ]
            }
          ]
        }
      ],
      attributes: {
        exclude: ['cpf', 'rg', 'rg_issuer', 'rg_state', 'mother_name', 'father_name']
      }
    });
  }

  /**
   * Buscar manager por user_id
   */
  async findByUserId(userId) {
    return await this.findById(userId);
  }

  /**
   * Buscar times gerenciados por um manager
   */
  async findTeamsByManagerId(managerId) {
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
              attributes: ['id', 'full_name', 'email', 'status']
            }
          ]
        }
      ],
      order: [['name', 'ASC']]
    });
  }

  /**
   * Estatísticas de um manager
   */
  async getManagerStats(managerId) {
    const teams = await models.Team.findAll({
      where: { manager_id: managerId },
      attributes: [
        'id',
        'name',
        'status',
        'target_monthly',
        [
          models.sequelize.literal(`(
            SELECT COUNT(*)
            FROM agent_profiles
            WHERE agent_profiles.team_id = Team.id
            AND agent_profiles.deleted_at IS NULL
          )`),
          'agents_count'
        ]
      ],
      raw: true
    });

    const totalTeams = teams.length;
    const activeTeams = teams.filter(t => t.status === 'active').length;
    const totalAgents = teams.reduce((sum, t) => sum + parseInt(t.agents_count || 0), 0);
    const totalTarget = teams.reduce((sum, t) => sum + parseFloat(t.target_monthly || 0), 0);

    return {
      manager_id: managerId,
      teams: {
        total: totalTeams,
        active: activeTeams,
        inactive: totalTeams - activeTeams
      },
      agents: {
        total: totalAgents
      },
      targets: {
        monthly_total: parseFloat(totalTarget).toFixed(2)
      },
      teams_details: teams
    };
  }

  /**
   * Criar novo manager (atribuir role manager a um usuário)
   */
  async create(userId) {
    // Buscar role de manager
    const managerRole = await models.Role.findOne({
      where: { name: 'manager' }
    });

    if (!managerRole) {
      throw new Error('Role manager não encontrada');
    }

    // Verificar se usuário existe
    const user = await models.User.findByPk(userId);
    if (!user) {
      throw new Error('Usuário não encontrado');
    }

    // Verificar se já é manager
    const existingRole = await models.UserRole.findOne({
      where: {
        user_id: userId,
        role_id: managerRole.id
      }
    });

    if (existingRole) {
      throw new Error('Usuário já possui role de manager');
    }

    // Atribuir role
    await models.UserRole.create({
      user_id: userId,
      role_id: managerRole.id
    });

    return await this.findById(userId);
  }

  /**
   * Remover role de manager de um usuário
   */
  async remove(userId) {
    const managerRole = await models.Role.findOne({
      where: { name: 'manager' }
    });

    if (!managerRole) {
      throw new Error('Role manager não encontrada');
    }

    const deleted = await models.UserRole.destroy({
      where: {
        user_id: userId,
        role_id: managerRole.id
      }
    });

    return deleted > 0;
  }

  /**
   * Verificar se usuário é manager
   */
  async isManager(userId) {
    const managerRole = await models.Role.findOne({
      where: { name: 'manager' }
    });

    if (!managerRole) {
      return false;
    }

    const userRole = await models.UserRole.findOne({
      where: {
        user_id: userId,
        role_id: managerRole.id
      }
    });

    return !!userRole;
  }
}

export default new ManagerRepository();
