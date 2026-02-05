import { Router } from 'express';
import UserController from '../Controller/UserController.js';
import { validate } from '../Middleware/validation.middleware.js';
import { authMiddleware, authorize } from '../Middleware/auth.middleware.js';
import { createUserSchema, updateUserSchema, changePasswordSchema } from '../validators/user.validator.js';

const router = Router();

// Todas as rotas requerem autenticação
router.use(authMiddleware);

/**
 * @swagger
 * /api/v1/users:
 *   get:
 *     summary: Listar todos os usuários
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Lista de usuários
 */
router.get('/', authorize('view_users', 'manage_users'), UserController.getAllUsers);

/**
 * @swagger
 * /api/v1/users/{id}:
 *   get:
 *     summary: Buscar usuário por ID
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.get('/:id', UserController.getUserById);

/**
 * @swagger
 * /api/v1/users:
 *   post:
 *     summary: Criar novo usuário
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.post('/', authorize('manage_users'), validate(createUserSchema), UserController.createUser);

/**
 * @swagger
 * /api/v1/users/{id}:
 *   put:
 *     summary: Atualizar usuário
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.put('/:id', validate(updateUserSchema), UserController.updateUser);

/**
 * @swagger
 * /api/v1/users/{id}:
 *   delete:
 *     summary: Deletar usuário
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.delete('/:id', authorize('manage_users'), UserController.deleteUser);

/**
 * @swagger
 * /api/v1/users/{id}/status:
 *   patch:
 *     summary: Atualizar status do usuário
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.patch('/:id/status', authorize('manage_users'), UserController.updateUserStatus);

/**
 * @swagger
 * /api/v1/users/{id}/change-password:
 *   post:
 *     summary: Alterar senha do usuário
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.post('/:id/change-password', validate(changePasswordSchema), UserController.changePassword);

/**
 * @swagger
 * /api/v1/users/role/{roleSlug}:
 *   get:
 *     summary: Buscar usuários por role
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.get('/role/:roleSlug', authorize('view_users', 'manage_users'), UserController.getUsersByRole);

/**
 * @swagger
 * /api/v1/users/{id}/roles:
 *   put:
 *     summary: Atribuir roles ao usuário (substitui existentes)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.put('/:id/roles', authorize('manage_roles'), UserController.assignRoles);

/**
 * @swagger
 * /api/v1/users/{id}/roles/{roleId}:
 *   post:
 *     summary: Adicionar role ao usuário
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.post('/:id/roles/:roleId', authorize('manage_roles'), UserController.addRole);

/**
 * @swagger
 * /api/v1/users/{id}/roles/{roleId}:
 *   delete:
 *     summary: Remover role do usuário
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.delete('/:id/roles/:roleId', authorize('manage_roles'), UserController.removeRole);

/**
 * @swagger
 * /api/v1/users/{id}/reset-password:
 *   post:
 *     summary: Resetar senha (admin) - envia nova senha via WhatsApp
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.post('/:id/reset-password', authorize('manage_users'), UserController.resetPassword);

/**
 * @swagger
 * /api/v1/users/me/profile:
 *   get:
 *     summary: Buscar perfil próprio
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.get('/me/profile', UserController.getMyProfile);

/**
 * @swagger
 * /api/v1/users/me/profile:
 *   put:
 *     summary: Atualizar perfil próprio
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.put('/me/profile', UserController.updateMyProfile);

/**
 * @swagger
 * /api/v1/users/stats:
 *   get:
 *     summary: Estatísticas de usuários
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.get('/stats', authorize('view_users', 'manage_users'), UserController.getUserStats);

export default router;
