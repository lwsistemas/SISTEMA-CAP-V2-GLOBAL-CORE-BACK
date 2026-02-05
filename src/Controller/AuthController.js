import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../dto/ApiResponse.js';
import AuthService from '../Service/AuthService.js';

class AuthController {
  /**
   * @route POST /api/v1/auth/login
   * @desc Login do usuário
   * @access Public
   */
  login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const result = await AuthService.login(email, password);

    return ApiResponse.success(res, result, 'Login realizado com sucesso');
  });

  /**
   * @route POST /api/v1/auth/register
   * @desc Registro de novo usuário
   * @access Public
   */
  register = asyncHandler(async (req, res) => {
    const userData = req.body;

    const result = await AuthService.register(userData);

    return ApiResponse.created(res, result, 'Usuário registrado com sucesso');
  });

  /**
   * @route POST /api/v1/auth/refresh-token
   * @desc Renovar token de acesso
   * @access Public
   */
  refreshToken = asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;

    const result = await AuthService.refreshToken(refreshToken);

    return ApiResponse.success(res, result, 'Token renovado com sucesso');
  });

  /**
   * @route POST /api/v1/auth/logout
   * @desc Logout do usuário
   * @access Private
   */
  logout = asyncHandler(async (req, res) => {
    const userId = req.user.id;

    const result = await AuthService.logout(userId);

    return ApiResponse.success(res, result, 'Logout realizado com sucesso');
  });

  /**
   * @route POST /api/v1/auth/forgot-password
   * @desc Solicitar recuperação de senha
   * @access Public
   */
  forgotPassword = asyncHandler(async (req, res) => {
    const { email } = req.body;

    const result = await AuthService.forgotPassword(email);

    return ApiResponse.success(res, result);
  });

  /**
   * @route POST /api/v1/auth/reset-password
   * @desc Resetar senha
   * @access Public
   */
  resetPassword = asyncHandler(async (req, res) => {
    const { token, password } = req.body;

    const result = await AuthService.resetPassword(token, password);

    return ApiResponse.success(res, result, 'Senha alterada com sucesso');
  });

  /**
   * @route GET /api/v1/auth/me
   * @desc Obter dados do usuário autenticado
   * @access Private
   */
  me = asyncHandler(async (req, res) => {
    const userId = req.user.id;

    const user = await AuthService.getMe(userId);

    return ApiResponse.success(res, user);
  });
}

export default new AuthController();
