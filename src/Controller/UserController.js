import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../dto/ApiResponse.js';
import UserService from '../Service/UserService.js';

class UserController {
  /**
   * @route GET /api/v1/users
   * @desc Listar todos os usuários (com paginação e filtros)
   * @access Private (Admin)
   */
  getAllUsers = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10, status, search } = req.query;

    const filters = {
      page: parseInt(page),
      limit: parseInt(limit),
      filters: { status, search },
    };

    const result = await UserService.getAllUsers(filters);

    return ApiResponse.paginated(
      res,
      result.users,
      {
        page: result.page,
        limit: result.limit,
        total: result.total,
      },
      'Usuários recuperados com sucesso'
    );
  });

  /**
   * @route GET /api/v1/users/:id
   * @desc Buscar usuário por ID
   * @access Private
   */
  getUserById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const user = await UserService.getUserById(id);

    return ApiResponse.success(res, user, 'Usuário encontrado');
  });

  /**
   * @route POST /api/v1/users
   * @desc Criar novo usuário
   * @access Private (Admin)
   */
  createUser = asyncHandler(async (req, res) => {
    const userData = req.body;

    const user = await UserService.createUser(userData);

    return ApiResponse.created(res, user, 'Usuário criado com sucesso');
  });

  /**
   * @route PUT /api/v1/users/:id
   * @desc Atualizar usuário
   * @access Private
   */
  updateUser = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const userData = req.body;

    const user = await UserService.updateUser(id, userData);

    return ApiResponse.success(res, user, 'Usuário atualizado com sucesso');
  });

  /**
   * @route DELETE /api/v1/users/:id
   * @desc Deletar usuário (soft delete)
   * @access Private (Admin)
   */
  deleteUser = asyncHandler(async (req, res) => {
    const { id } = req.params;

    await UserService.deleteUser(id);

    return ApiResponse.noContent(res);
  });

  /**
   * @route PATCH /api/v1/users/:id/status
   * @desc Atualizar status do usuário
   * @access Private (Admin)
   */
  updateUserStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const user = await UserService.updateUserStatus(id, status);

    return ApiResponse.success(res, user, 'Status atualizado com sucesso');
  });

  /**
   * @route POST /api/v1/users/:id/change-password
   * @desc Alterar senha do usuário
   * @access Private
   */
  changePassword = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { oldPassword, newPassword } = req.body;

    const result = await UserService.changePassword(id, oldPassword, newPassword);

    return ApiResponse.success(res, result);
  });

  /**
   * @route GET /api/v1/users/role/:roleSlug
   * @desc Buscar usuários por role
   * @access Private (Admin)
   */
  getUsersByRole = asyncHandler(async (req, res) => {
    const { roleSlug } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const result = await UserService.getUsersByRole(roleSlug, {
      page: parseInt(page),
      limit: parseInt(limit)
    });

    return ApiResponse.paginated(
      res,
      result.users,
      {
        page: result.page,
        limit: result.limit,
        total: result.total
      },
      `Usuários com role ${roleSlug}`
    );
  });

  /**
   * @route PUT /api/v1/users/:id/roles
   * @desc Atribuir roles a usuário (substitui existentes)
   * @access Private (Admin)
   */
  assignRoles = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { roleIds } = req.body;

    if (!Array.isArray(roleIds) || roleIds.length === 0) {
      return ApiResponse.error(res, 'roleIds deve ser um array não vazio', 400);
    }

    const user = await UserService.assignRoles(id, roleIds);

    return ApiResponse.success(res, user, 'Roles atribuídas com sucesso');
  });

  /**
   * @route POST /api/v1/users/:id/roles/:roleId
   * @desc Adicionar role ao usuário
   * @access Private (Admin)
   */
  addRole = asyncHandler(async (req, res) => {
    const { id, roleId } = req.params;

    const user = await UserService.addRole(id, parseInt(roleId));

    return ApiResponse.success(res, user, 'Role adicionada com sucesso');
  });

  /**
   * @route DELETE /api/v1/users/:id/roles/:roleId
   * @desc Remover role do usuário
   * @access Private (Admin)
   */
  removeRole = asyncHandler(async (req, res) => {
    const { id, roleId } = req.params;

    const user = await UserService.removeRole(id, parseInt(roleId));

    return ApiResponse.success(res, user, 'Role removida com sucesso');
  });

  /**
   * @route POST /api/v1/users/:id/reset-password
   * @desc Resetar senha (admin) - envia nova senha via WhatsApp
   * @access Private (Admin)
   */
  resetPassword = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const result = await UserService.resetPassword(id);

    return ApiResponse.success(res, result);
  });

  /**
   * @route GET /api/v1/users/me/profile
   * @desc Buscar perfil próprio
   * @access Private
   */
  getMyProfile = asyncHandler(async (req, res) => {
    const userId = req.user.id; // Vem do authMiddleware

    const profile = await UserService.getMyProfile(userId);

    return ApiResponse.success(res, profile, 'Perfil recuperado');
  });

  /**
   * @route PUT /api/v1/users/me/profile
   * @desc Atualizar perfil próprio
   * @access Private
   */
  updateMyProfile = asyncHandler(async (req, res) => {
    const userId = req.user.id;

    const profile = await UserService.updateMyProfile(userId, req.body);

    return ApiResponse.success(res, profile, 'Perfil atualizado com sucesso');
  });

  /**
   * @route GET /api/v1/users/stats
   * @desc Estatísticas de usuários
   * @access Private (Admin)
   */
  getUserStats = asyncHandler(async (req, res) => {
    const stats = await UserService.getUserStats();

    return ApiResponse.success(res, stats, 'Estatísticas recuperadas');
  });
}

export default new UserController();
