import ManagerService from '../Service/ManagerService.js';

/**
 * Controller para gerenciamento de Managers
 */
class ManagerController {
  /**
   * Listar todos os managers
   */
  async getAllManagers(req, res, next) {
    try {
      const { page, limit, status, search } = req.query;

      const result = await ManagerService.getAllManagers({
        page,
        limit,
        status,
        search
      });

      return res.status(200).json({
        success: true,
        message: 'Managers listados com sucesso',
        data: result.managers,
        pagination: result.pagination
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Buscar manager por ID
   */
  async getManagerById(req, res, next) {
    try {
      const { id } = req.params;

      const manager = await ManagerService.getManagerById(id);

      return res.status(200).json({
        success: true,
        message: 'Manager encontrado',
        data: manager
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Buscar times gerenciados por um manager
   */
  async getTeamsByManagerId(req, res, next) {
    try {
      const { id } = req.params;

      const teams = await ManagerService.getTeamsByManagerId(id);

      return res.status(200).json({
        success: true,
        message: 'Times do manager obtidos com sucesso',
        data: teams
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Obter estatísticas de um manager
   */
  async getManagerStats(req, res, next) {
    try {
      const { id } = req.params;

      const stats = await ManagerService.getManagerStats(id);

      return res.status(200).json({
        success: true,
        message: 'Estatísticas do manager obtidas com sucesso',
        data: stats
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Promover usuário a manager
   */
  async promoteToManager(req, res, next) {
    try {
      const { userId } = req.body;

      const manager = await ManagerService.promoteToManager(userId);

      return res.status(201).json({
        success: true,
        message: 'Usuário promovido a manager com sucesso',
        data: manager
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Remover role de manager
   */
  async demoteManager(req, res, next) {
    try {
      const { id } = req.params;

      const result = await ManagerService.demoteManager(id);

      return res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cadastro completo de manager (User + vincular times)
   */
  async createManagerComplete(req, res, next) {
    try {
      const { full_name, email, phone, cpf, teams, status } = req.body;

      // Validação básica
      if (!full_name || !email || !phone || !cpf || !teams || !Array.isArray(teams) || teams.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Dados obrigatórios: full_name, email, phone, cpf, teams (array com pelo menos 1 time)'
        });
      }

      const result = await ManagerService.createManagerComplete({
        full_name,
        email,
        phone,
        cpf,
        teams,
        status: status || 'active'
      });

      return res.status(201).json({
        success: true,
        message: 'Manager criado com sucesso',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new ManagerController();
