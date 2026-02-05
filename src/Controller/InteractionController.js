import InteractionService from '../Service/InteractionService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { BadRequestError } from '../exceptions/ApiError.js';

/**
 * InteractionController
 *
 * Endpoints para gerenciar interações com clientes
 */
class InteractionController {
  /**
   * GET /api/v1/interactions
   * Listar todas as interações com filtros
   */
  listAllInteractions = asyncHandler(async (req, res) => {
    const user = req.user;
    const filters = {
      type: req.query.type,
      leadId: req.query.leadId,
      agentId: req.query.agentId,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      limit: parseInt(req.query.limit) || 50,
      offset: parseInt(req.query.offset) || 0,
    };

    const result = await InteractionService.listAllInteractions(filters, user);

    return res.status(200).json({
      success: true,
      data: result.interactions,
      pagination: {
        total: result.total,
        limit: result.limit,
        offset: result.offset,
      },
    });
  });

  /**
   * POST /api/v1/clients/:clientId/interactions
   * Criar nova interação
   */
  createInteraction = asyncHandler(async (req, res) => {
    const { clientId } = req.params;
    const user = req.user;

    // Validações básicas
    const validTypes = ['call', 'email', 'whatsapp', 'meeting', 'note', 'status_change', 'system'];
    const validDirections = ['inbound', 'outbound'];
    const validOutcomes = ['positive', 'negative', 'neutral', 'no_answer', 'scheduled'];

    if (req.body.type && !validTypes.includes(req.body.type)) {
      throw new BadRequestError(`Tipo inválido. Use: ${validTypes.join(', ')}`);
    }

    if (req.body.direction && !validDirections.includes(req.body.direction)) {
      throw new BadRequestError(`Direção inválida. Use: ${validDirections.join(', ')}`);
    }

    if (req.body.outcome && !validOutcomes.includes(req.body.outcome)) {
      throw new BadRequestError(`Resultado (outcome) inválido. Use: ${validOutcomes.join(', ')}`);
    }

    const interactionData = {
      client_id: clientId,
      type: req.body.type,
      direction: req.body.direction,
      subject: req.body.subject,
      description: req.body.description,
      outcome: req.body.outcome,
      duration_minutes: req.body.duration_minutes,
      scheduled_at: req.body.scheduled_at,
      next_followup_at: req.body.next_followup_at,
      metadata: req.body.metadata,
      is_private: req.body.is_private || false,
    };

    const interaction = await InteractionService.createInteraction(interactionData, user);

    res.status(201).json({
      success: true,
      message: 'Interação criada com sucesso',
      data: interaction,
    });
  });

  /**
   * GET /api/v1/clients/:clientId/interactions
   * Listar interações de um cliente
   */
  listClientInteractions = asyncHandler(async (req, res) => {
    const { clientId } = req.params;
    const user = req.user;

    const options = {
      limit: parseInt(req.query.limit) || 50,
      offset: parseInt(req.query.offset) || 0,
      type: req.query.type,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
    };

    const result = await InteractionService.listClientInteractions(clientId, user, options);

    res.status(200).json({
      success: true,
      data: result.data,
      meta: result.meta,
    });
  });

  /**
   * GET /api/v1/clients/:clientId/journey
   * Buscar jornada completa do cliente
   */
  getClientJourney = asyncHandler(async (req, res) => {
    const { clientId } = req.params;
    const user = req.user;

    const journey = await InteractionService.getClientJourney(clientId, user);

    res.status(200).json({
      success: true,
      data: journey,
    });
  });

  /**
   * PUT /api/v1/clients/:clientId/status
   * Mudar status do cliente (cria interação automaticamente)
   */
  changeClientStatus = asyncHandler(async (req, res) => {
    const { clientId } = req.params;
    const { new_status, description } = req.body;
    const user = req.user;

    if (!new_status) {
      throw new BadRequestError('Novo status é obrigatório');
    }

    const interaction = await InteractionService.changeClientStatus(
      clientId,
      new_status,
      description,
      user
    );

    res.status(200).json({
      success: true,
      message: 'Status do cliente alterado com sucesso',
      data: interaction,
    });
  });

  /**
   * GET /api/v1/interactions/my-tasks
   * Buscar minhas tarefas pendentes (follow-ups)
   */
  getMyTasks = asyncHandler(async (req, res) => {
    const user = req.user;

    const options = {
      limit: parseInt(req.query.limit) || 20,
      offset: parseInt(req.query.offset) || 0,
    };

    const tasks = await InteractionService.getMyTasks(user, options);

    res.status(200).json({
      success: true,
      data: tasks,
    });
  });

  /**
   * GET /api/v1/interactions/my-schedule
   * Buscar minha agenda (compromissos agendados)
   */
  getMySchedule = asyncHandler(async (req, res) => {
    const user = req.user;

    const options = {
      limit: parseInt(req.query.limit) || 50,
      offset: parseInt(req.query.offset) || 0,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
    };

    const schedule = await InteractionService.getMySchedule(user, options);

    res.status(200).json({
      success: true,
      data: schedule,
    });
  });

  /**
   * PUT /api/v1/interactions/:interactionId/complete
   * Marcar tarefa como concluída
   */
  completeTask = asyncHandler(async (req, res) => {
    const { interactionId } = req.params;
    const user = req.user;

    const interaction = await InteractionService.completeTask(interactionId, user);

    res.status(200).json({
      success: true,
      message: 'Tarefa marcada como concluída',
      data: interaction,
    });
  });

  /**
   * GET /api/v1/interactions/stats
   * Buscar estatísticas de interações
   */
  getStats = asyncHandler(async (req, res) => {
    const user = req.user;

    const filters = {
      startDate: req.query.startDate,
      endDate: req.query.endDate,
    };

    const stats = await InteractionService.getStats(user, filters);

    res.status(200).json({
      success: true,
      data: stats,
    });
  });

  /**
   * POST /api/v1/interactions/schedule-meeting
   * Agendar reunião
   */
  scheduleMeeting = asyncHandler(async (req, res) => {
    const { client_id, scheduled_at, subject, description, duration_minutes, meeting_type, meeting_link, location, attendees } = req.body;
    const user = req.user;

    if (!client_id || !scheduled_at) {
      throw new BadRequestError('client_id e scheduled_at são obrigatórios');
    }

    const interaction = await InteractionService.scheduleMeeting(client_id, {
      scheduled_at,
      subject,
      description,
      duration_minutes,
      meeting_type,
      meeting_link,
      location,
      attendees,
    }, user);

    res.status(201).json({
      success: true,
      message: 'Reunião agendada com sucesso',
      data: interaction,
    });
  });

  /**
   * POST /api/v1/interactions/schedule-followup
   * Agendar follow-up
   */
  scheduleFollowup = asyncHandler(async (req, res) => {
    const { client_id, scheduled_at, subject, description, followup_reason, priority, next_followup_at } = req.body;
    const user = req.user;

    if (!client_id || !scheduled_at) {
      throw new BadRequestError('client_id e scheduled_at são obrigatórios');
    }

    const interaction = await InteractionService.scheduleFollowup(client_id, {
      scheduled_at,
      subject,
      description,
      followup_reason,
      priority,
      next_followup_at,
    }, user);

    res.status(201).json({
      success: true,
      message: 'Follow-up agendado com sucesso',
      data: interaction,
    });
  });

  /**
   * GET /api/v1/interactions/scheduled
   * Listar agendamentos pendentes
   */
  listScheduled = asyncHandler(async (req, res) => {
    const user = req.user;
    const filters = {
      type: req.query.type,
      client_id: req.query.client_id,
    };

    const interactions = await InteractionService.listScheduledInteractions(filters, user);

    res.status(200).json({
      success: true,
      data: interactions,
    });
  });

  /**
   * PATCH /api/v1/interactions/:id/complete
   * Completar/finalizar agendamento
   */
  completeScheduled = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { outcome, notes, actual_duration_minutes } = req.body;
    const user = req.user;

    const interaction = await InteractionService.completeScheduledInteraction(id, {
      outcome,
      notes,
      actual_duration_minutes,
    }, user);

    res.status(200).json({
      success: true,
      message: 'Agendamento finalizado com sucesso',
      data: interaction,
    });
  });
}

export default new InteractionController();
