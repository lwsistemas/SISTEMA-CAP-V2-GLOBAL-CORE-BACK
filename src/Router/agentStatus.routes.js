import { Router } from 'express';
import AgentStatusController from '../Controller/AgentStatusController.js';
import { authMiddleware, authorize } from '../Middleware/auth.middleware.js';

const router = Router();

// Todas as rotas requerem autenticação
router.use(authMiddleware);

/**
 * @swagger
 * tags:
 *   name: Agent Status
 *   description: Gerenciamento de status de agentes em tempo real (Redis)
 */

/**
 * @swagger
 * /api/v1/agents/status:
 *   post:
 *     summary: Define status do agente (available, busy, away, offline)
 *     tags: [Agent Status]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [available, busy, away, offline]
 *                 example: available
 *               metadata:
 *                 type: object
 *                 example: { "reason": "lunch_break" }
 *     responses:
 *       200:
 *         description: Status atualizado com sucesso
 */
router.post('/status', AgentStatusController.setStatus);

/**
 * @swagger
 * /api/v1/agents/status/me:
 *   get:
 *     summary: Obtém meu status atual
 *     tags: [Agent Status]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Status retornado
 */
router.get('/status/me', AgentStatusController.getMyStatus);

/**
 * @swagger
 * /api/v1/agents/status/heartbeat:
 *   post:
 *     summary: Heartbeat - mantém agente online (enviar a cada 60s)
 *     tags: [Agent Status]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Heartbeat registrado
 */
router.post('/status/heartbeat', AgentStatusController.heartbeat);

/**
 * @swagger
 * /api/v1/agents/call/start:
 *   post:
 *     summary: Iniciar chamada (muda status para busy)
 *     tags: [Agent Status]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - call_id
 *             properties:
 *               call_id:
 *                 type: string
 *                 example: "call_123456"
 *     responses:
 *       200:
 *         description: Chamada iniciada
 */
router.post('/call/start', AgentStatusController.startCall);

/**
 * @swagger
 * /api/v1/agents/call/end:
 *   post:
 *     summary: Finalizar chamada (volta para available)
 *     tags: [Agent Status]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Chamada finalizada
 */
router.post('/call/end', AgentStatusController.endCall);

/**
 * @swagger
 * /api/v1/agents/status/{id}:
 *   get:
 *     summary: Obtém status de um agente específico
 *     tags: [Agent Status]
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
 *         description: Status do agente
 */
router.get('/status/:id', authorize('view_agents', 'manage_agents'), AgentStatusController.getAgentStatus);

/**
 * @swagger
 * /api/v1/agents/status/team/{teamId}:
 *   get:
 *     summary: Lista status de todos agentes de um time
 *     tags: [Agent Status]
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
 *         description: Status dos agentes do time
 */
router.get('/status/team/:teamId', authorize('view_agents', 'manage_agents'), AgentStatusController.getTeamStatus);

/**
 * @swagger
 * /api/v1/agents/status/online:
 *   get:
 *     summary: Lista todos agentes online
 *     tags: [Agent Status]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de agentes online
 */
router.get('/status/online', authorize('view_agents', 'manage_agents'), AgentStatusController.getOnlineAgents);

/**
 * @swagger
 * /api/v1/agents/status/available:
 *   get:
 *     summary: Lista agentes disponíveis (status=available)
 *     tags: [Agent Status]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de agentes disponíveis
 */
router.get('/status/available', authorize('view_agents', 'manage_agents'), AgentStatusController.getAvailableAgents);

/**
 * @swagger
 * /api/v1/agents/status/stats:
 *   get:
 *     summary: Estatísticas gerais de status
 *     tags: [Agent Status]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Estatísticas
 */
router.get('/status/stats', authorize('view_agents', 'manage_agents'), AgentStatusController.getStats);

export default router;
