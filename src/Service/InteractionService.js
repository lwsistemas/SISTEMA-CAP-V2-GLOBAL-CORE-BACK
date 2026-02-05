import InteractionRepository from '../Repositories/InteractionRepository.js';
import ClientRepository from '../Repositories/ClientRepository.js';
// import InteractionEngine from '../Engine/InteractionEngine.js'; // TODO: Implementar
import { logger } from '../Config/logger.js';
import { NotFoundError, ForbiddenError, BadRequestError } from '../exceptions/ApiError.js';
import { models } from '../database/index.js';

class InteractionService {
  /**
   * Listar todas as interações com filtros e paginação
   */
  async listAllInteractions(filters = {}, user) {
    const options = {
      limit: filters.limit || 50,
      offset: filters.offset || 0,
      type: filters.type,
      client_id: filters.leadId || filters.client_id,
      user_id: filters.agentId || filters.user_id,
      startDate: filters.startDate,
      endDate: filters.endDate,
    };

    const interactions = await InteractionRepository.findAll(user.id, user.role, options);
    const total = await InteractionRepository.countAll(user.id, user.role, {
      type: filters.type,
      client_id: filters.leadId || filters.client_id,
      user_id: filters.agentId || filters.user_id,
      startDate: filters.startDate,
      endDate: filters.endDate,
    });

    logger.info(`[InteractionService] Listed ${interactions.length} interactions for user ${user.id} (role: ${user.role})`);

    return {
      interactions,
      total,
      limit: options.limit,
      offset: options.offset,
    };
  }

  /**
   * Criar nova interação
   */
  async createInteraction(data, user) {
    // Validar se o cliente existe
    const client = await ClientRepository.findById(data.client_id);
    if (!client) {
      throw new NotFoundError('Cliente não encontrado');
    }

    // Verificar se o usuário tem permissão para criar interação nesse cliente
    await this.validateUserAccess(client, user);

    // Criar interação
    const interactionData = {
      ...data,
      user_id: user.id,
    };

    const interaction = await InteractionRepository.create(interactionData);

    // Se for mudança de status, atualizar o cliente
    if (data.type === 'status_change' && data.new_status) {
      await this.updateClientStatus(client, data.new_status, data.old_status);
    }

    // Criar snap (espelho) no ClientJourney para aparecer na Timeline
    await this._createJourneySnapshot(interaction, client, user);

    // TODO: Processar via Engine (notificações, follow-ups, etc)
    // await InteractionEngine.createInteraction(...);

    logger.info(`[InteractionService] Interaction ${interaction.id} created for client ${client.id}`);

    return await InteractionRepository.findById(interaction.id, { includeClient: true });
  }

  /**
   * Listar interações de um cliente
   */
  async listClientInteractions(clientId, user, options = {}) {
    // Validar se o cliente existe
    const client = await ClientRepository.findById(clientId);
    if (!client) {
      throw new NotFoundError('Cliente não encontrado');
    }

    // Verificar permissão
    await this.validateUserAccess(client, user);

    // Buscar interações
    const interactions = await InteractionRepository.findByClient(clientId, user.id, user.role, options);

    const total = await InteractionRepository.countByClient(clientId, user.id, user.role, options);

    return {
      data: interactions,
      meta: {
        total,
        limit: options.limit || 50,
        offset: options.offset || 0,
      },
    };
  }

  /**
   * Buscar jornada completa do cliente
   */
  async getClientJourney(clientId, user) {
    // Validar se o cliente existe
    const client = await ClientRepository.findById(clientId);
    if (!client) {
      throw new NotFoundError('Cliente não encontrado');
    }

    // Verificar permissão
    await this.validateUserAccess(client, user);

    // Buscar todas as interações em ordem cronológica
    const journey = await InteractionRepository.findClientJourney(clientId, user.id, user.role);

    return {
      client: {
        id: client.id,
        full_name: client.full_name,
        email: client.email,
        phone: client.phone,
        status: client.status,
        created_at: client.created_at,
      },
      journey,
    };
  }

  /**
   * Mudar status do cliente (com interação automática)
   */
  async changeClientStatus(clientId, newStatus, description, user) {
    // Validar se o cliente existe
    const client = await ClientRepository.findById(clientId);
    if (!client) {
      throw new NotFoundError('Cliente não encontrado');
    }

    // Verificar permissão
    await this.validateUserAccess(client, user);

    const oldStatus = client.status;

    // Não pode mudar para o mesmo status
    if (oldStatus === newStatus) {
      throw new BadRequestError('Cliente já está neste status');
    }

    // Validar transição de status
    this.validateStatusTransition(oldStatus, newStatus);

    // Criar interação de mudança de status
    const interaction = await this.createInteraction(
      {
        client_id: clientId,
        type: 'status_change',
        description: description || `Status alterado de ${oldStatus} para ${newStatus}`,
        old_status: oldStatus,
        new_status: newStatus,
      },
      user
    );

    return interaction;
  }

  /**
   * Buscar minhas tarefas (follow-ups pendentes)
   */
  async getMyTasks(user, options = {}) {
    return await InteractionRepository.findPendingFollowups(user.id, user.role, options);
  }

  /**
   * Buscar minha agenda
   */
  async getMySchedule(user, options = {}) {
    return await InteractionRepository.findScheduled(user.id, user.role, options);
  }

  /**
   * Marcar tarefa como concluída
   */
  async completeTask(interactionId, user) {
    // Buscar interação
    const interaction = await InteractionRepository.findById(interactionId);
    if (!interaction) {
      throw new NotFoundError('Interação não encontrada');
    }

    // Verificar se o usuário é o dono da tarefa
    if (interaction.user_id !== user.id && user.role !== 'admin') {
      throw new ForbiddenError('Você não tem permissão para completar esta tarefa');
    }

    // Verificar se já foi concluída
    if (interaction.completed_at) {
      throw new BadRequestError('Esta tarefa já foi concluída');
    }

    return await InteractionRepository.markAsCompleted(interactionId, user.id);
  }

  /**
   * Buscar estatísticas de interações
   */
  async getStats(user, filters = {}) {
    return await InteractionRepository.getStats(user.id, user.role, filters);
  }

  // ==================== HELPER METHODS ====================

  /**
   * Validar se o usuário tem acesso ao cliente
   */
  async validateUserAccess(client, user) {
    // Admin tem acesso total
    if (user.role === 'admin') {
      return true;
    }

    // Manager tem acesso ao time dele
    if (user.role === 'manager') {
      // TODO: Implementar verificação de time
      return true;
    }

    // Agente só tem acesso aos clientes dele
    if (user.role === 'agent') {
      if (client.assigned_agent_id !== user.id) {
        throw new ForbiddenError('Você não tem permissão para acessar este cliente');
      }
    }

    return true;
  }

  /**
   * Validar transição de status
   */
  validateStatusTransition(oldStatus, newStatus) {
    const validTransitions = {
      lead: ['prospect', 'contacted', 'qualified', 'active', 'discarded'],
      prospect: ['negotiation', 'customer', 'active', 'discarded'],
      contacted: ['qualified', 'prospect', 'active', 'discarded'],
      qualified: ['proposal', 'prospect', 'active', 'discarded'],
      proposal: ['negotiation', 'prospect', 'active', 'discarded'],
      negotiation: ['customer', 'won', 'lost', 'active', 'discarded'],
      won: ['active', 'customer'],
      lost: ['win_back', 'reactivated'],
      customer: ['active', 'at_risk', 'inactive'],
      active: ['at_risk', 'churned', 'inactive', 'customer'],
      at_risk: ['active', 'churned', 'win_back', 'inactive'],
      inactive: ['win_back', 'churned', 'reactivated', 'active'],
      churned: ['win_back', 'reactivated'],
      win_back: ['reactivated', 'churned', 'active'],
      reactivated: ['active', 'customer'],
    };

    const allowed = validTransitions[oldStatus];

    if (!allowed || !allowed.includes(newStatus)) {
      throw new BadRequestError(`Transição de status inválida: ${oldStatus} → ${newStatus}`);
    }

    return true;
  }

  /**
   * Atualizar status do cliente
   */
  async updateClientStatus(client, newStatus, oldStatus) {
    client.status = newStatus;
    await client.save();

    // Criar registro na jornada
    await models.ClientJourney.create({
      client_id: client.id,
      stage: this._mapStatusToJourneyStage(newStatus),
      status: 'in_progress',
      title: 'Mudança de status',
      description: `Status alterado de ${oldStatus} para ${newStatus}`,
      assigned_to: client.assigned_agent_id || null,
      started_at: new Date(),
      metadata: {
        event_type: 'status_change',
        from_status: oldStatus,
        to_status: newStatus,
      },
    });

    logger.info(`[InteractionService] Client ${client.id} status changed: ${oldStatus} → ${newStatus}`);
  }

  /**
   * Mapeia status do cliente para stage do journey
   * ENUM válido: 'lead', 'prospect', 'negotiation', 'customer', 'retention', 'churn_prevention', 'win_back'
   */
  _mapStatusToJourneyStage(status) {
    const stageMap = {
      lead: 'lead',
      prospect: 'prospect',
      contacted: 'prospect',
      qualified: 'prospect',
      proposal: 'negotiation',
      negotiation: 'negotiation',
      won: 'customer',
      lost: 'churn_prevention',
      customer: 'customer',
      active: 'retention',
      at_risk: 'churn_prevention',
      inactive: 'churn_prevention',
      churned: 'win_back',
      win_back: 'win_back',
      reactivated: 'retention',
    };

    return stageMap[status] || 'lead';
  }

  /**
   * Criar snapshot (espelho) da interação no ClientJourney
   * Isso faz com que a interação apareça na Timeline
   */
  async _createJourneySnapshot(interaction, client, user) {
    // Não criar snap duplicado para status_change (já cria em updateClientStatus)
    if (interaction.type === 'status_change') {
      return;
    }

    const title = this._getJourneyTitle(interaction);
    const stage = this._mapInteractionTypeToStage(interaction.type, client.status);

    await models.ClientJourney.create({
      client_id: interaction.client_id,
      stage: stage,
      status: interaction.outcome === 'scheduled' ? 'pending' : 'completed',
      title: title,
      description: interaction.description || interaction.subject,
      assigned_to: user.id,
      started_at: interaction.scheduled_at || interaction.created_at || new Date(),
      completed_at: interaction.completed_at || null,
      metadata: {
        interaction_id: interaction.id,
        interaction_type: interaction.type,
        is_snapshot: true, // Flag para identificar que é um snap
      },
    });

    logger.info(`[InteractionService] Journey snapshot created for interaction ${interaction.id}`);
  }

  /**
   * Gera título amigável para o journey baseado no tipo de interação
   */
  _getJourneyTitle(interaction) {
    const titles = {
      call: '📞 Ligação realizada',
      email: '📧 E-mail enviado',
      whatsapp: '💬 Mensagem WhatsApp',
      sms: '📱 SMS enviado',
      meeting: '🤝 Reunião agendada',
      note: '📝 Nota adicionada',
      proposal: '💰 Proposta enviada',
      contract: '📄 Contrato enviado',
      payment: '💳 Pagamento registrado',
      document: '📎 Documento anexado',
      task: '✅ Tarefa criada',
    };

    // Se for follow-up (note com metadata)
    if (interaction.type === 'note' && interaction.metadata?.interaction_subtype === 'follow_up') {
      return '⏰ Follow-up agendado';
    }

    return titles[interaction.type] || `${interaction.type} - ${interaction.subject || 'Interação'}`;
  }

  /**
   * Mapeia tipo de interação para stage do journey
   */
  _mapInteractionTypeToStage(type, currentStatus) {
    // Se tiver status atual, usa ele como base
    if (currentStatus) {
      return this._mapStatusToJourneyStage(currentStatus);
    }

    // Senão, mapeia por tipo
    // ENUM válido: 'lead', 'prospect', 'negotiation', 'customer', 'retention', 'churn_prevention', 'win_back'
    const stageMap = {
      call: 'prospect',
      email: 'prospect',
      whatsapp: 'prospect',
      sms: 'prospect',
      meeting: 'negotiation',
      note: 'prospect',
      proposal: 'negotiation',
      contract: 'negotiation',
      payment: 'customer',
      document: 'prospect',
      task: 'prospect',
    };

    return stageMap[type] || 'prospect';
  }

  /**
   * Agendar reunião
   */
  async scheduleMeeting(clientId, data, user) {
    const client = await ClientRepository.findById(clientId);
    if (!client) {
      throw new NotFoundError('Cliente não encontrado');
    }

    const meetingData = {
      client_id: clientId,
      user_id: user.id,
      type: 'meeting',
      subject: data.subject || 'Reunião agendada',
      description: data.description || 'Reunião agendada',
      scheduled_at: new Date(data.scheduled_at),
      duration_minutes: data.duration_minutes || 60,
      outcome: 'scheduled',
      metadata: {
        meeting_type: data.meeting_type || 'video',
        meeting_link: data.meeting_link || null,
        location: data.location || null,
        attendees: data.attendees || [],
        reminder_sent: false,
      },
    };

    const interaction = await InteractionRepository.create(meetingData);

    // Criar snap (espelho) no ClientJourney para aparecer na Timeline
    await this._createJourneySnapshot(interaction, client, user);

    logger.info(`[InteractionService] Meeting scheduled: ${interaction.id} for client ${clientId} at ${data.scheduled_at}`);

    return await InteractionRepository.findById(interaction.id, { includeClient: true });
  }

  /**
   * Agendar follow-up
   */
  async scheduleFollowup(clientId, data, user) {
    const client = await ClientRepository.findById(clientId);
    if (!client) {
      throw new NotFoundError('Cliente não encontrado');
    }

    const followupData = {
      client_id: clientId,
      user_id: user.id,
      type: 'note',
      subject: data.subject || 'Follow-up agendado',
      description: data.description || 'Follow-up agendado',
      scheduled_at: new Date(data.scheduled_at),
      next_followup_at: data.next_followup_at ? new Date(data.next_followup_at) : null,
      outcome: 'scheduled',
      metadata: {
        interaction_subtype: 'follow_up',
        followup_reason: data.followup_reason || 'general',
        priority: data.priority || 'normal',
        reminder_sent: false,
      },
    };

    const interaction = await InteractionRepository.create(followupData);

    // Criar snap (espelho) no ClientJourney para aparecer na Timeline
    await this._createJourneySnapshot(interaction, client, user);

    logger.info(`[InteractionService] Follow-up scheduled: ${interaction.id} for client ${clientId} at ${data.scheduled_at}`);

    return await InteractionRepository.findById(interaction.id, { includeClient: true });
  }

  /**
   * Listar agendamentos pendentes
   */
  async listScheduledInteractions(filters = {}, user) {
    const options = {
      startDate: filters.start_date || new Date(),
      endDate: filters.end_date,
    };

    if (filters.client_id) {
      options.clientId = filters.client_id;
    }

    return await InteractionRepository.findScheduled(user.id, user.role, options);
  }

  /**
   * Completar/finalizar agendamento
   */
  async completeScheduledInteraction(interactionId, data, user) {
    const interaction = await InteractionRepository.findById(interactionId);
    if (!interaction) {
      throw new NotFoundError('Agendamento não encontrado');
    }

    if (interaction.outcome !== 'scheduled') {
      throw new BadRequestError('Esta interação já foi finalizada');
    }

    const updateData = {
      outcome: data.outcome || 'completed',
      completed_at: new Date(),
      description: data.notes || interaction.description,
      metadata: {
        ...interaction.metadata,
        completed_by: user.id,
        actual_duration_minutes: data.actual_duration_minutes || null,
      },
    };

    await InteractionRepository.update(interactionId, updateData);

    logger.info(`[InteractionService] Interaction ${interactionId} completed with outcome: ${data.outcome}`);

    return await InteractionRepository.findById(interactionId, { includeClient: true });
  }
}

export default new InteractionService();
