import MenuService from '../Service/MenuService.js';
import { logger } from '../Config/logger.js';
import { models } from '../database/index.js';

export class MenuController {
  /**
   * Retorna o menu do usuário logado baseado em suas permissões
   */
  async getMenu(req, res, next) {
    try {
      const userId = req.user.id;

      // Busca os roles completos do usuário do banco de dados
      const user = await models.User.findByPk(userId, {
        include: [{
          model: models.Role,
          as: 'roles',
          through: { attributes: [] },
        }],
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Usuário não encontrado',
        });
      }

      // Extrai todas as permissões dos roles do usuário
      const userPermissions = [];

      if (user.roles && user.roles.length > 0) {
        user.roles.forEach((role) => {
          if (role.permissions) {
            // Se permissions está como string JSON, faz parse
            let permissions = role.permissions;
            if (typeof permissions === 'string') {
              try {
                permissions = JSON.parse(permissions);
              } catch (e) {
                logger.warn(`Erro ao fazer parse das permissões do role ${role.id}:`, e);
                permissions = [];
              }
            }

            if (Array.isArray(permissions)) {
              userPermissions.push(...permissions);
            }
          }
        });
      }

      // Remove duplicatas
      const uniquePermissions = [...new Set(userPermissions)];

      logger.info(`Construindo menu para usuário ${userId} com ${uniquePermissions.length} permissões`);

      // Constrói o menu filtrado
      const menu = MenuService.buildMenuForUser(uniquePermissions);

      return res.status(200).json({
        success: true,
        data: {
          menu,
          permissions: uniquePermissions,
        },
      });
    } catch (error) {
      logger.error('Erro ao buscar menu:', error);
      next(error);
    }
  }

  /**
   * Retorna menu completo (apenas para admins)
   */
  async getFullMenu(req, res, next) {
    try {
      const menu = MenuService.getFullMenu();

      return res.status(200).json({
        success: true,
        data: menu,
      });
    } catch (error) {
      logger.error('Erro ao buscar menu completo:', error);
      next(error);
    }
  }

  /**
   * Retorna lista de todas as permissões disponíveis no sistema
   */
  async getAllPermissions(req, res, next) {
    try {
      const permissions = MenuService.getAllPermissions();

      return res.status(200).json({
        success: true,
        data: permissions,
      });
    } catch (error) {
      logger.error('Erro ao buscar permissões:', error);
      next(error);
    }
  }
}

export default new MenuController();
