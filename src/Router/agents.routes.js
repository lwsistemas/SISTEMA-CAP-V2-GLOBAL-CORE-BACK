import { Router } from 'express';
import AgentController from '../Controller/AgentController.js';
import { authMiddleware, authorize } from '../Middleware/auth.middleware.js';
import { hierarchyMiddleware } from '../Middleware/hierarchy.middleware.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Agents
 *   description: Gerenciamento de Agents (Agentes de Vendas)
 */

/**
 * @swagger
 * /api/v1/agents:
 *   get:
 *     summary: Listar todos os agentes
 *     description: Retorna lista paginada de agentes com filtros hierárquicos
 *     tags: [Agents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive, on_leave, terminated]
 *       - in: query
 *         name: teamId
 *         schema:
 *           type: integer
 *         description: Filtrar por time
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Buscar por nome, email ou código
 *     responses:
 *       200:
 *         description: Lista de agentes
 */
router.get(
  '/',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['view_agents']),
  AgentController.getAllAgents
);

/**
 * @swagger
 * /api/v1/agents/count-by-status:
 *   get:
 *     summary: Contar agentes por status
 *     description: Retorna a contagem de agentes agrupados por status
 *     tags: [Agents]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Contagem de agentes por status
 */
router.get(
  '/count-by-status',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['view_agents']),
  AgentController.getAgentCountByStatus
);

/**
 * @swagger
 * /api/v1/agents/{id}:
 *   get:
 *     summary: Buscar agente por ID
 *     description: Retorna detalhes completos de um agente
 *     tags: [Agents]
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
 *         description: Detalhes do agente
 *       404:
 *         description: Agente não encontrado
 */
router.get(
  '/:id',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['view_agents']),
  AgentController.getAgentById
);

/**
 * @swagger
 * /api/v1/agents/user/{userId}:
 *   get:
 *     summary: Buscar agente por user_id
 *     description: Retorna perfil de agente vinculado a um usuário
 *     tags: [Agents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Perfil do agente
 *       404:
 *         description: Agente não encontrado
 */
router.get(
  '/user/:userId',
  authMiddleware,
  authorize(['view_agents']),
  AgentController.getAgentByUserId
);

/**
 * @swagger
 * /api/v1/agents/team/{teamId}:
 *   get:
 *     summary: Listar agentes de um time
 *     description: Retorna todos os agentes de um time específico
 *     tags: [Agents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: teamId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Lista de agentes do time
 */
router.get(
  '/team/:teamId',
  authMiddleware,
  authorize(['view_agents', 'view_teams']),
  AgentController.getAgentsByTeamId
);

/**
 * @swagger
 * /api/v1/agents/{id}/stats:
 *   get:
 *     summary: Estatísticas do agente
 *     description: Retorna métricas e estatísticas de performance do agente
 *     tags: [Agents]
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
 *         description: Estatísticas do agente
 */
router.get(
  '/:id/stats',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['view_agents']),
  AgentController.getAgentStats
);

/**
 * @swagger
 * /api/v1/agents/create:
 *   post:
 *     summary: Cadastro completo de agente (User + AgentProfile)
 *     description: Cria usuário e perfil de agente em uma única requisição
 *     tags: [Agents]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - agent_code
 *               - team_id
 *               - user
 *             properties:
 *               agent_code:
 *                 type: string
 *                 example: AG008
 *               department:
 *                 type: string
 *                 example: Vendas
 *               position:
 *                 type: string
 *                 example: AGENTE
 *               commission_rate:
 *                 type: number
 *                 example: 5.00
 *               team_id:
 *                 type: integer
 *                 example: 1
 *               status:
 *                 type: string
 *                 enum: [active, inactive, on_leave, terminated]
 *                 default: active
 *               user:
 *                 type: object
 *                 required:
 *                   - full_name
 *                   - email
 *                   - phone
 *                 properties:
 *                   full_name:
 *                     type: string
 *                     example: João Silva
 *                   email:
 *                     type: string
 *                     example: joao@demo.com
 *                   phone:
 *                     type: string
 *                     example: 11987654321
 *                   cpf:
 *                     type: string
 *                     example: 123.456.789-00
 *     responses:
 *       201:
 *         description: Agente criado com sucesso
 *       400:
 *         description: Dados inválidos
 */
router.post(
  '/create',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['manage_agents']),
  AgentController.createAgentComplete
);

/**
 * @swagger
 * /api/v1/agents:
 *   post:
 *     summary: Criar novo perfil de agente (requer user_id existente)
 *     description: Cria um perfil de agente para um usuário já cadastrado
 *     tags: [Agents]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - user_id
 *               - agent_code
 *             properties:
 *               user_id:
 *                 type: integer
 *                 example: 5
 *               agent_code:
 *                 type: string
 *                 example: AG008
 *               department:
 *                 type: string
 *                 example: Vendas
 *               position:
 *                 type: string
 *                 example: Agente de Vendas
 *               team_id:
 *                 type: integer
 *                 example: 1
 *               supervisor_id:
 *                 type: integer
 *                 example: 2
 *               hire_date:
 *                 type: string
 *                 format: date
 *                 example: 2026-01-15
 *               status:
 *                 type: string
 *                 enum: [active, inactive, on_leave, terminated]
 *                 default: active
 *               work_schedule:
 *                 type: string
 *                 example: Segunda a Sexta, 9h-18h
 *               salary:
 *                 type: number
 *                 example: 3500.00
 *               commission_rate:
 *                 type: number
 *                 example: 5.00
 *               metadata:
 *                 type: object
 *     responses:
 *       201:
 *         description: Agente criado com sucesso
 *       400:
 *         description: Dados inválidos
 */
router.post(
  '/',
  authMiddleware,
  authorize(['manage_agents']),
  AgentController.createAgent
);

/**
 * @swagger
 * /api/v1/agents/{id}:
 *   put:
 *     summary: Atualizar perfil de agente
 *     description: Atualiza dados de um agente existente
 *     tags: [Agents]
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
 *               agent_code:
 *                 type: string
 *               department:
 *                 type: string
 *               position:
 *                 type: string
 *               team_id:
 *                 type: integer
 *               supervisor_id:
 *                 type: integer
 *               status:
 *                 type: string
 *               work_schedule:
 *                 type: string
 *               salary:
 *                 type: number
 *               commission_rate:
 *                 type: number
 *               metadata:
 *                 type: object
 *     responses:
 *       200:
 *         description: Agente atualizado com sucesso
 *       404:
 *         description: Agente não encontrado
 */
router.put(
  '/:id',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['manage_agents']),
  AgentController.updateAgent
);

/**
 * @swagger
 * /api/v1/agents/{id}:
 *   delete:
 *     summary: Deletar perfil de agente
 *     description: Remove um perfil de agente (soft delete)
 *     tags: [Agents]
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
 *         description: Agente deletado com sucesso
 *       404:
 *         description: Agente não encontrado
 */
router.delete(
  '/:id',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['manage_agents']),
  AgentController.deleteAgent
);

/**
 * @swagger
 * /api/v1/agents/{id}/assign-team:
 *   patch:
 *     summary: Atribuir agente a um time
 *     description: Vincula um agente a um time específico
 *     tags: [Agents]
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
 *             required:
 *               - teamId
 *             properties:
 *               teamId:
 *                 type: integer
 *                 example: 1
 *     responses:
 *       200:
 *         description: Agente atribuído ao time
 *       404:
 *         description: Agente ou time não encontrado
 */
router.patch(
  '/:id/assign-team',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['manage_agents', 'manage_teams']),
  AgentController.assignAgentToTeam
);

/**
 * @swagger
 * /api/v1/agents/{id}/remove-team:
 *   patch:
 *     summary: Remover agente de um time
 *     description: Remove a vinculação de um agente com seu time
 *     tags: [Agents]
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
 *         description: Agente removido do time
 *       404:
 *         description: Agente não encontrado
 */
router.patch(
  '/:id/remove-team',
  authMiddleware,
  hierarchyMiddleware,
  authorize(['manage_agents', 'manage_teams']),
  AgentController.removeAgentFromTeam
);

/**
 * @swagger
 * components:
 *   schemas:
 *     Agent:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         user_id:
 *           type: integer
 *         agent_code:
 *           type: string
 *         department:
 *           type: string
 *         position:
 *           type: string
 *         team_id:
 *           type: integer
 *         supervisor_id:
 *           type: integer
 *         hire_date:
 *           type: string
 *           format: date
 *         status:
 *           type: string
 *         work_schedule:
 *           type: string
 *         salary:
 *           type: number
 *         commission_rate:
 *           type: number
 *         metadata:
 *           type: object
 *         user:
 *           type: object
 *           properties:
 *             id:
 *               type: integer
 *             full_name:
 *               type: string
 *             email:
 *               type: string
 *             phone:
 *               type: string
 *             status:
 *               type: string
 *         team:
 *           type: object
 *           properties:
 *             id:
 *               type: integer
 *             name:
 *               type: string
 *             status:
 *               type: string
 */

export default router;
