import { Router } from 'express';
import ManagerController from '../Controller/ManagerController.js';
import { authMiddleware, authorize } from '../Middleware/auth.middleware.js';
import { hierarchyMiddleware } from '../Middleware/hierarchy.middleware.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Managers
 *   description: Gerenciamento de Managers (Gerentes de Time)
 */

/**
 * @swagger
 * /api/v1/managers:
 *   get:
 *     summary: Listar todos os managers
 *     description: Retorna lista paginada de managers com seus times
 *     tags: [Managers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Número da página
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Itens por página
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive]
 *         description: Filtrar por status
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Buscar por nome ou email
 *     responses:
 *       200:
 *         description: Lista de managers
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Manager'
 *                 pagination:
 *                   type: object
 */
router.get(
  '/',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['view_managers']),
  ManagerController.getAllManagers
);

/**
 * @swagger
 * /api/v1/managers/{id}:
 *   get:
 *     summary: Buscar manager por ID
 *     description: Retorna detalhes completos de um manager incluindo seus times e agentes
 *     tags: [Managers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID do manager
 *     responses:
 *       200:
 *         description: Detalhes do manager
 *       404:
 *         description: Manager não encontrado
 */
router.get(
  '/:id',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['view_managers']),
  ManagerController.getManagerById
);

/**
 * @swagger
 * /api/v1/managers/{id}/teams:
 *   get:
 *     summary: Listar times de um manager
 *     description: Retorna todos os times gerenciados por um manager específico
 *     tags: [Managers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Lista de times do manager
 *       404:
 *         description: Manager não encontrado
 */
router.get(
  '/:id/teams',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['view_managers', 'view_teams']),
  ManagerController.getTeamsByManagerId
);

/**
 * @swagger
 * /api/v1/managers/{id}/stats:
 *   get:
 *     summary: Estatísticas do manager
 *     description: Retorna métricas e estatísticas de performance do manager
 *     tags: [Managers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Estatísticas do manager
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 manager_id:
 *                   type: integer
 *                 teams:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                     active:
 *                       type: integer
 *                     inactive:
 *                       type: integer
 *                 agents:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                 targets:
 *                   type: object
 *                   properties:
 *                     monthly_total:
 *                       type: string
 */
router.get(
  '/:id/stats',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['view_managers']),
  ManagerController.getManagerStats
);

/**
 * @swagger
 * /api/v1/managers/create:
 *   post:
 *     summary: Cadastro completo de manager (User + vincular times)
 *     description: Cria usuário, atribui role manager e vincula times em uma única requisição
 *     tags: [Managers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - full_name
 *               - email
 *               - phone
 *               - teams
 *             properties:
 *               full_name:
 *                 type: string
 *                 example: Carlos Gerente
 *               email:
 *                 type: string
 *                 example: carlos@demo.com
 *               phone:
 *                 type: string
 *                 example: 11987654321
 *               cpf:
 *                 type: string
 *                 example: 123.456.789-00
 *               teams:
 *                 type: array
 *                 items:
 *                   type: integer
 *                 example: [1, 2, 3]
 *               status:
 *                 type: string
 *                 enum: [active, inactive]
 *                 default: active
 *     responses:
 *       201:
 *         description: Manager criado com sucesso
 *       400:
 *         description: Dados inválidos
 */
router.post(
  '/create',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['manage_roles']),
  ManagerController.createManagerComplete
);

/**
 * @swagger
 * /api/v1/managers:
 *   post:
 *     summary: Promover usuário existente a manager
 *     description: Atribui role de manager a um usuário já cadastrado
 *     tags: [Managers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *             properties:
 *               userId:
 *                 type: integer
 *                 example: 5
 *     responses:
 *       201:
 *         description: Usuário promovido a manager
 *       400:
 *         description: Dados inválidos
 */
router.post(
  '/',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['manage_roles']),
  ManagerController.promoteToManager
);

/**
 * @swagger
 * /api/v1/managers/{id}:
 *   delete:
 *     summary: Remover role de manager
 *     description: Remove a role de manager de um usuário
 *     tags: [Managers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Role de manager removida
 *       404:
 *         description: Manager não encontrado
 */
router.delete(
  '/:id',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['manage_roles']),
  ManagerController.demoteManager
);

/**
 * @swagger
 * components:
 *   schemas:
 *     Manager:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         full_name:
 *           type: string
 *         email:
 *           type: string
 *         phone:
 *           type: string
 *         status:
 *           type: string
 *         roles:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               id:
 *                 type: integer
 *               name:
 *                 type: string
 *               display_name:
 *                 type: string
 *         managedTeams:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               id:
 *                 type: integer
 *               name:
 *                 type: string
 *               status:
 *                 type: string
 *               target_monthly:
 *                 type: number
 */

export default router;
