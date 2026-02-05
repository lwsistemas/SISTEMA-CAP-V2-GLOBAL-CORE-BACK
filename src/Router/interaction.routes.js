import express from 'express';
import InteractionController from '../Controller/InteractionController.js';
import { authMiddleware } from '../Middleware/auth.middleware.js';

const router = express.Router();

// Todas as rotas requerem autenticação
router.use(authMiddleware);

// ==================== ROTA GERAL ====================

/**
 * @route   GET /api/v1/interactions
 * @desc    Listar todas as interações com filtros
 * @access  Private (Agent, Manager, Admin)
 * @query   type - Filtrar por tipo de interação
 * @query   leadId - Filtrar por ID do cliente
 * @query   agentId - Filtrar por ID do agente
 * @query   startDate - Filtrar por data inicial
 * @query   endDate - Filtrar por data final
 * @query   limit - Limite de resultados (padrão: 50)
 * @query   offset - Offset para paginação (padrão: 0)
 */
router.get('/interactions', InteractionController.listAllInteractions);

// ==================== ROTAS DE TAREFAS E ESTATÍSTICAS ====================

/**
 * @route   GET /api/v1/interactions/my-tasks
 * @desc    Buscar minhas tarefas pendentes (follow-ups)
 * @access  Private (Agent, Manager, Admin)
 */
router.get('/interactions/my-tasks', InteractionController.getMyTasks);

/**
 * @route   GET /api/v1/interactions/my-schedule
 * @desc    Buscar minha agenda (compromissos agendados)
 * @access  Private (Agent, Manager, Admin)
 */
router.get('/interactions/my-schedule', InteractionController.getMySchedule);

/**
 * @route   GET /api/v1/interactions/stats
 * @desc    Buscar estatísticas de interações
 * @access  Private (Agent, Manager, Admin)
 */
router.get('/interactions/stats', InteractionController.getStats);

// ==================== ROTAS ESPECIAIS ====================

/**
 * @route   PUT /api/v1/interactions/:interactionId/complete
 * @desc    Marcar tarefa como concluída
 * @access  Private (Agent, Manager, Admin)
 */
router.put('/interactions/:interactionId/complete', InteractionController.completeTask);

// ==================== ROTAS DE AGENDAMENTO ====================

/**
 * @swagger
 * /api/v1/interactions/schedule-meeting:
 *   post:
 *     summary: Agendar reunião
 *     tags: [Interactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - client_id
 *               - scheduled_at
 *               - subject
 *             properties:
 *               client_id:
 *                 type: integer
 *                 example: 1
 *               scheduled_at:
 *                 type: string
 *                 format: date-time
 *                 example: "2026-02-10T14:00:00"
 *               subject:
 *                 type: string
 *                 example: "Apresentação do produto"
 *               description:
 *                 type: string
 *                 example: "Reunião para apresentar funcionalidades do sistema"
 *               duration_minutes:
 *                 type: integer
 *                 example: 60
 *               meeting_type:
 *                 type: string
 *                 enum: [video, phone, in_person]
 *                 example: "video"
 *               meeting_link:
 *                 type: string
 *                 example: "https://meet.google.com/xxx-xxxx-xxx"
 *               location:
 *                 type: string
 *                 example: "Escritório - Sala 2"
 *     responses:
 *       201:
 *         description: Reunião agendada com sucesso
 *       400:
 *         description: Dados inválidos
 */
router.post('/interactions/schedule-meeting', InteractionController.scheduleMeeting);

/**
 * @swagger
 * /api/v1/interactions/schedule-followup:
 *   post:
 *     summary: Agendar follow-up
 *     tags: [Interactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - client_id
 *               - scheduled_at
 *               - subject
 *             properties:
 *               client_id:
 *                 type: integer
 *                 example: 1
 *               scheduled_at:
 *                 type: string
 *                 format: date-time
 *                 example: "2026-02-10T10:00:00"
 *               subject:
 *                 type: string
 *                 example: "Verificar interesse na proposta"
 *               description:
 *                 type: string
 *                 example: "Cliente pediu para retornar em 3 dias"
 *               followup_reason:
 *                 type: string
 *                 enum: [general, pending_response, quotation_sent, post_sale, renewal, feedback]
 *                 example: "quotation_sent"
 *               priority:
 *                 type: string
 *                 enum: [low, normal, high, urgent]
 *                 example: "normal"
 *     responses:
 *       201:
 *         description: Follow-up agendado com sucesso
 *       400:
 *         description: Dados inválidos
 */
router.post('/interactions/schedule-followup', InteractionController.scheduleFollowup);

/**
 * @swagger
 * /api/v1/interactions/scheduled:
 *   get:
 *     summary: Listar agendamentos pendentes
 *     tags: [Interactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [meeting, note]
 *         description: Filtrar por tipo (meeting ou note para follow-ups)
 *       - in: query
 *         name: client_id
 *         schema:
 *           type: integer
 *         description: Filtrar por cliente
 *     responses:
 *       200:
 *         description: Lista de agendamentos pendentes
 */
router.get('/interactions/scheduled', InteractionController.listScheduled);

/**
 * @swagger
 * /api/v1/interactions/{id}/complete:
 *   patch:
 *     summary: Completar/finalizar agendamento
 *     tags: [Interactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID da interação
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               outcome:
 *                 type: string
 *                 enum: [completed, positive, negative, no_answer]
 *                 example: "completed"
 *               notes:
 *                 type: string
 *                 example: "Reunião realizada com sucesso"
 *               actual_duration_minutes:
 *                 type: integer
 *                 example: 45
 *     responses:
 *       200:
 *         description: Agendamento finalizado com sucesso
 *       404:
 *         description: Agendamento não encontrado
 */
router.patch('/interactions/:id/complete', InteractionController.completeScheduled);

// ==================== ROTAS DE CLIENTE ====================

/**
 * @route   POST /api/v1/interactions/clients/:clientId
 * @desc    Criar nova interação para um cliente
 * @access  Private (Agent, Manager, Admin)
 */
router.post('/interactions/clients/:clientId', InteractionController.createInteraction);

/**
 * @route   GET /api/v1/interactions/clients/:clientId
 * @desc    Listar interações de um cliente
 * @access  Private (Agent, Manager, Admin)
 */
router.get('/interactions/clients/:clientId', InteractionController.listClientInteractions);

/**
 * @route   GET /api/v1/interactions/clients/:clientId/journey
 * @desc    Buscar jornada completa do cliente (timeline)
 * @access  Private (Agent, Manager, Admin)
 */
router.get('/interactions/clients/:clientId/journey', InteractionController.getClientJourney);

/**
 * @route   PUT /api/v1/interactions/clients/:clientId/status
 * @desc    Mudar status do cliente (cria interação automaticamente)
 * @access  Private (Agent, Manager, Admin)
 */
router.put('/interactions/clients/:clientId/status', InteractionController.changeClientStatus);

export default router;
