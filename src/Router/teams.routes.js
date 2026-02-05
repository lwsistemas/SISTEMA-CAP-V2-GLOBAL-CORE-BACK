import { Router } from 'express';
import TeamController from '../Controller/TeamController.js';
import { authMiddleware, authorize } from '../Middleware/auth.middleware.js';
import { hierarchyMiddleware } from '../Middleware/hierarchy.middleware.js';
import { validate } from '../Middleware/validation.middleware.js';
import { teamValidators } from '../validators/teamValidator.js';

const router = Router();

/**
 * @swagger
 * /api/v1/teams:
 *   get:
 *     summary: Listar todos os times
 *     description: Retorna lista paginada de times com filtros
 *     tags: [Teams]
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
 *     responses:
 *       200:
 *         description: Lista de times
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Team'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     total:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 */
router.get(
  '/',
  authMiddleware,
  hierarchyMiddleware,
  validate(teamValidators.listTeams.query, 'query'),
  TeamController.getAllTeams
);

/**
 * @swagger
 * /api/v1/teams/{id}:
 *   get:
 *     summary: Buscar time por ID
 *     description: Retorna detalhes completos de um time incluindo gerente e agentes
 *     tags: [Teams]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID do time
 *     responses:
 *       200:
 *         description: Detalhes do time
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Team'
 *       404:
 *         description: Time não encontrado
 */
router.get(
  '/:id',
  authMiddleware,
  hierarchyMiddleware,
  validate(teamValidators.getTeamById.params, 'params'),
  TeamController.getTeamById
);

/**
 * @swagger
 * /api/v1/teams:
 *   post:
 *     summary: Criar novo time
 *     description: Cria um novo time no sistema
 *     tags: [Teams]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 example: Time Vendas SP
 *               description:
 *                 type: string
 *                 example: Time responsável pela região de São Paulo
 *               manager_id:
 *                 type: integer
 *                 example: 2
 *               status:
 *                 type: string
 *                 enum: [active, inactive]
 *                 default: active
 *               target_monthly:
 *                 type: number
 *                 format: float
 *                 example: 50000.00
 *               metadata:
 *                 type: object
 *     responses:
 *       201:
 *         description: Time criado com sucesso
 *       400:
 *         description: Dados inválidos
 */
router.post(
  '/',
  authMiddleware,
  hierarchyMiddleware,
  validate(teamValidators.createTeam.body, 'body'),
  TeamController.createTeam
);

/**
 * @swagger
 * /api/v1/teams/{id}:
 *   put:
 *     summary: Atualizar time
 *     description: Atualiza dados de um time existente
 *     tags: [Teams]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               manager_id:
 *                 type: integer
 *               status:
 *                 type: string
 *                 enum: [active, inactive]
 *               target_monthly:
 *                 type: number
 *               metadata:
 *                 type: object
 *     responses:
 *       200:
 *         description: Time atualizado com sucesso
 *       404:
 *         description: Time não encontrado
 */
router.put(
  '/:id',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['view_teams', 'view_managers']),
  validate(teamValidators.updateTeam.params, 'params'),
  validate(teamValidators.updateTeam.body, 'body'),
  TeamController.updateTeam
);

/**
 * @swagger
 * /api/v1/teams/{id}:
 *   delete:
 *     summary: Deletar time
 *     description: Remove um time do sistema (soft delete)
 *     tags: [Teams]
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
 *         description: Time deletado com sucesso
 *       404:
 *         description: Time não encontrado
 */
router.delete(
  '/:id',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['view_teams']),
  validate(teamValidators.deleteTeam.params, 'params'),
  TeamController.deleteTeam
);

/**
 * @swagger
 * /api/v1/teams/manager/{managerId}:
 *   get:
 *     summary: Listar times de um gerente
 *     description: Retorna todos os times gerenciados por um usuário específico
 *     tags: [Teams]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: managerId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Lista de times do gerente
 */
router.get(
  '/manager/:managerId',
  authMiddleware,
  TeamController.getTeamsByManager
);

/**
 * @swagger
 * /api/v1/teams/{id}/stats:
 *   get:
 *     summary: Estatísticas do time
 *     description: Retorna métricas e estatísticas de performance do time
 *     tags: [Teams]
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
 *         description: Estatísticas do time
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                 name:
 *                   type: string
 *                 manager:
 *                   type: object
 *                 target_monthly:
 *                   type: number
 *                 agents_count:
 *                   type: integer
 *                 active_agents:
 *                   type: integer
 *       404:
 *         description: Time não encontrado
 */
router.get(
  '/:id/stats',
  authMiddleware,
  TeamController.getTeamStats
);

/**
 * @swagger
 * components:
 *   schemas:
 *     Team:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         name:
 *           type: string
 *           example: Time Vendas SP
 *         description:
 *           type: string
 *           example: Time responsável pela região de São Paulo
 *         manager_id:
 *           type: integer
 *           example: 2
 *         manager:
 *           type: object
 *           properties:
 *             id:
 *               type: integer
 *             full_name:
 *               type: string
 *             email:
 *               type: string
 *         status:
 *           type: string
 *           enum: [active, inactive]
 *           example: active
 *         target_monthly:
 *           type: number
 *           format: float
 *           example: 50000.00
 *         agents:
 *           type: array
 *           items:
 *             type: object
 *         metadata:
 *           type: object
 *         created_at:
 *           type: string
 *           format: date-time
 *         updated_at:
 *           type: string
 *           format: date-time
 */

export default router;
