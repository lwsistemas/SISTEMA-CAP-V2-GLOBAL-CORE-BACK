import { models } from '../database/index.js';

/**
 * Controller com endpoints auxiliares para dropdowns/selects do frontend
 */
class HelperController {
  /**
   * Listar times disponíveis (para dropdowns)
   */
  async getTeamsDropdown(req, res, next) {
    try {
      const teams = await models.Team.findAll({
        where: { status: 'active' },
        attributes: ['id', 'name', 'status'],
        order: [['name', 'ASC']]
      });

      return res.status(200).json({
        success: true,
        data: teams
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Listar usuários disponíveis para promover a Manager/Agent
   */
  async getUsersAvailableForRole(req, res, next) {
    try {
      const { role } = req.query; // 'manager' ou 'agent'

      // Buscar usuários que NÃO têm a role especificada
      const users = await models.User.findAll({
        attributes: ['id', 'full_name', 'email', 'status'],
        where: { status: 'active' },
        include: [
          {
            model: models.Role,
            as: 'roles',
            attributes: ['slug'],
            through: { attributes: [] }
          }
        ],
        order: [['full_name', 'ASC']]
      });

      // Filtrar usuários que não têm a role
      const availableUsers = users.filter(user => {
        const userRoles = user.roles.map(r => r.slug);
        return !userRoles.includes(role);
      });

      return res.status(200).json({
        success: true,
        data: availableUsers.map(u => ({
          id: u.id,
          full_name: u.full_name,
          email: u.email
        }))
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Listar managers disponíveis (para atribuir a times)
   */
  async getManagersDropdown(req, res, next) {
    try {
      const managerRole = await models.Role.findOne({ where: { slug: 'manager' } });

      if (!managerRole) {
        return res.status(200).json({ success: true, data: [] });
      }

      const managers = await models.User.findAll({
        attributes: ['id', 'full_name', 'email'],
        include: [
          {
            model: models.Role,
            as: 'roles',
            where: { id: managerRole.id },
            through: { attributes: [] },
            attributes: []
          }
        ],
        where: { status: 'active' },
        order: [['full_name', 'ASC']]
      });

      return res.status(200).json({
        success: true,
        data: managers
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new HelperController();
