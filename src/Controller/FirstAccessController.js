import FirstAccessService from '../Service/FirstAccessService.js';

/**
 * Controller para gerenciar primeiro acesso (rotas públicas)
 */
class FirstAccessController {
  /**
   * Validar dados pessoais e enviar token via WhatsApp
   * POST /api/v1/first-access/validate
   */
  async validateAndSendToken(req, res, next) {
    try {
      const { fullName, email, phone, cpf } = req.body;

      // Validação básica
      if (!email || !cpf) {
        return res.status(400).json({
          success: false,
          message: 'Campos obrigatórios: email, cpf'
        });
      }

      const result = await FirstAccessService.validateAndSendToken(
        fullName,
        email,
        phone,
        cpf
      );

      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Trocar senha usando token do WhatsApp
   * POST /api/v1/first-access/change-password
   */
  async changePasswordWithToken(req, res, next) {
    try {
      const { email, cpf, token, newPassword } = req.body;

      // Validação básica
      if (!email || !cpf || !token || !newPassword) {
        return res.status(400).json({
          success: false,
          message: 'Campos obrigatórios: email, cpf, token, newPassword'
        });
      }

      const result = await FirstAccessService.changePasswordWithToken(
        email,
        cpf,
        token,
        newPassword
      );

      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}

export default new FirstAccessController();
