import { Op } from 'sequelize';
import User from '../Model/UserModel.js';
import { NotFoundError } from '../exceptions/ApiError.js';

export class UserRepository {
  async findAll({ page = 1, limit = 10, filters = {} }) {
    const offset = (page - 1) * limit;
    const where = {};

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.search) {
      where[Op.or] = [
        { full_name: { [Op.like]: `%${filters.search}%` } },
        { email: { [Op.like]: `%${filters.search}%` } },
      ];
    }

    const { rows, count } = await User.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']],
      include: [{ association: 'roles', attributes: ['id', 'name', 'slug'] }],
    });

    return {
      users: rows,
      total: count,
      page,
      limit,
    };
  }

  async findById(id) {
    const user = await User.findByPk(id, {
      include: [
        { association: 'roles', attributes: ['id', 'name', 'slug', 'permissions'] },
        { association: 'auth', attributes: ['last_login', 'login_attempts'], required: false },
      ],
    });

    if (!user) {
      throw new NotFoundError('Usuário não encontrado');
    }

    return user;
  }

  async findByEmail(email) {
    return User.findOne({
      where: { email },
      include: [
        { association: 'auth' },
        { association: 'roles' },
      ],
    });
  }

  async findByCPF(cpf) {
    return User.findOne({ where: { cpf } });
  }

  async create(userData) {
    return User.create(userData);
  }

  async update(id, userData) {
    const user = await this.findById(id);
    return user.update(userData);
  }

  async delete(id) {
    const user = await this.findById(id);
    return user.destroy();
  }

  async updateStatus(id, status) {
    const user = await this.findById(id);
    return user.update({ status });
  }

  /**
   * Buscar usuários por role
   */
  async findByRole(roleSlug, { page = 1, limit = 10 } = {}) {
    const offset = (page - 1) * limit;

    const { rows, count } = await User.findAndCountAll({
      limit,
      offset,
      order: [['created_at', 'DESC']],
      include: [
        {
          association: 'roles',
          where: { slug: roleSlug },
          attributes: ['id', 'name', 'slug']
        }
      ]
    });

    return {
      users: rows,
      total: count,
      page,
      limit
    };
  }

  /**
   * Buscar perfil com AgentProfile ou Teams gerenciados
   */
  async findProfileWithDetails(id) {
    const user = await User.findByPk(id, {
      include: [
        {
          association: 'roles',
          attributes: ['id', 'name', 'slug', 'permissions']
        },
        {
          association: 'auth',
          attributes: ['last_login', 'login_attempts', 'blocked_until'],
          required: false
        },
        {
          association: 'agent_profile',
          attributes: ['id', 'agent_code', 'department', 'position', 'commission_rate', 'team_id', 'status'],
          required: false,
          include: [
            {
              association: 'team',
              attributes: ['id', 'name', 'description']
            }
          ]
        },
        {
          association: 'managedTeams',
          attributes: ['id', 'name', 'description', 'status'],
          required: false
        }
      ]
    });

    if (!user) {
      throw new NotFoundError('Usuário não encontrado');
    }

    return user;
  }

  /**
   * Contar usuários ativos
   */
  async countActive() {
    return User.count({ where: { status: 'active' } });
  }

  /**
   * Contar usuários por role
   */
  async countByRole(roleSlug) {
    return User.count({
      include: [
        {
          association: 'roles',
          where: { slug: roleSlug }
        }
      ]
    });
  }
}

export default new UserRepository();
