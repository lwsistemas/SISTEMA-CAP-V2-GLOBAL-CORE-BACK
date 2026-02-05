import CompanySettingsService from '../Service/CompanySettingsService.js';

/**
 * Controller para configurações da empresa
 */
class CompanySettingsController {
  /**
   * Buscar configurações públicas (PÚBLICO - sem autenticação)
   * GET /api/v1/company/public
   */
  async getPublicSettings(req, res, next) {
    try {
      const settings = await CompanySettingsService.getPublicSettings();

      return res.status(200).json({
        success: true,
        data: settings
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Buscar configurações completas (PRIVADO - apenas admin)
   * GET /api/v1/company/full
   */
  async getFullSettings(req, res, next) {
    try {
      const settings = await CompanySettingsService.getFullSettings();

      return res.status(200).json({
        success: true,
        data: settings
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Atualizar configurações (PRIVADO - apenas admin)
   * PUT /api/v1/company
   */
  async updateSettings(req, res, next) {
    try {
      const settings = await CompanySettingsService.updateSettings(req.body);

      return res.status(200).json({
        success: true,
        message: 'Configurações atualizadas com sucesso',
        data: settings
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new CompanySettingsController();
