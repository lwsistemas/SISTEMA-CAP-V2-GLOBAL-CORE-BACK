import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../dto/ApiResponse.js';
import ClientService from '../Service/ClientService.js';
import { addLeadToQueue } from '../queues/leadDistributionQueue.js';
import RedisService from '../Service/RedisService.js';

class ClientController {

  /**
   * @route GET /api/v1/clients
   * @desc Listar todos os clientes (com paginação e filtros)
   * @access Private
   */

  getAllClients = asyncHandler(async (req, res) => {
    const {
      page = 1,
      limit = 10,
      status,
      client_type,
      assigned_agent_id,
      source,
      segment,
      search,
      created_from,
      created_to
    } = req.query;

    const filters = {
      page: parseInt(page),
      limit: parseInt(limit),
      filters: {
        status,
        client_type,
        assigned_agent_id,
        source,
        segment,
        search,
        created_from,
        created_to
      }
    };

    // Hierarquia vem do middleware
    const hierarchyContext = req.hierarchyContext;

    const result = await ClientService.getAllClients(filters, hierarchyContext);

    return ApiResponse.paginated(
      res,
      result.clients,
      {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages
      },
      'Clientes recuperados com sucesso'
    );
  });

  /**
   * @route GET /api/v1/clients/:id
   * @desc Buscar cliente por ID
   * @access Private
   */
  getClientById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const client = await ClientService.getClientById(id);

    return ApiResponse.success(res, client, 'Cliente encontrado');
  });

  /**
   * @route POST /api/v1/clients
   * @desc Criar novo cliente
   * @access Private
   */
  createClient = asyncHandler(async (req, res) => {
    const clientData = {
      ...req.body,
      created_by_user_id: req.user?.id
    };

    const client = await ClientService.createClient(clientData);

    // Se Manager não escolheu agente (assigned_agent_id = null), adiciona na fila
    if (!client.assigned_agent_id && client.status === 'lead') {
      await addLeadToQueue(
        {
          source: client.source,
          campaign: client.campaign,
          client_type: client.client_type,
          segment: client.segment
        },
        client.id
      );
      // Se fila falhar (Bull/Redis off), cron job vai processar depois
    }

    return ApiResponse.created(res, client, 'Cliente criado com sucesso');
  });

  /**
   * @route PUT /api/v1/clients/:id
   * @desc Atualizar cliente
   * @access Private
   */
  updateClient = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const clientData = req.body;

    const client = await ClientService.updateClient(id, clientData);

    return ApiResponse.success(res, client, 'Cliente atualizado com sucesso');
  });

  /**
   * @route DELETE /api/v1/clients/:id
   * @desc Deletar cliente (soft delete)
   * @access Private (Admin)
   */
  deleteClient = asyncHandler(async (req, res) => {
    const { id } = req.params;

    await ClientService.deleteClient(id);

    return ApiResponse.noContent(res);
  });

  /**
   * @route PATCH /api/v1/clients/:id/status
   * @desc Atualizar status do cliente
   * @access Private
   */
  updateStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.user?.id;

    if (!status) {
      return ApiResponse.error(res, 'Status é obrigatório', 400);
    }

    const client = await ClientService.updateStatus(id, status, userId);

    return ApiResponse.success(res, client, 'Status atualizado com sucesso');
  });

  /**
   * @route POST /api/v1/clients/:id/assign-agent
   * @desc Atribuir agente ao cliente
   * @access Private (Admin/Manager)
   */
  assignAgent = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { agent_id } = req.body;
    const userId = req.user?.id;

    if (!agent_id) {
      return ApiResponse.error(res, 'agent_id é obrigatório', 400);
    }

    const client = await ClientService.assignAgent(id, agent_id, userId);

    return ApiResponse.success(res, client, 'Agente atribuído com sucesso');
  });

  /**
   * @route GET /api/v1/clients/unassigned
   * @desc Buscar clientes sem agente atribuído
   * @access Private (Admin/Manager)
   */
  getUnassignedClients = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10 } = req.query;

    const result = await ClientService.getUnassignedClients({
      page: parseInt(page),
      limit: parseInt(limit)
    });

    return ApiResponse.paginated(
      res,
      result.clients,
      {
        page: result.page,
        limit: result.limit,
        total: result.total
      },
      'Clientes sem agente recuperados'
    );
  });

  /**
   * @route GET /api/v1/clients/:id/history
   * @desc Buscar histórico do cliente (journey)
   * @access Private
   */
  getClientHistory = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const history = await ClientService.getClientHistory(id);

    return ApiResponse.success(res, history, 'Histórico recuperado');
  });

  /**
   * @route POST /api/v1/clients/:id/interactions
   * @desc Adicionar interação ao cliente
   * @access Private
   */
  addInteraction = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const interactionData = req.body;
    const userId = req.user?.id;

    const interaction = await ClientService.addInteraction(id, interactionData, userId);

    return ApiResponse.created(res, interaction, 'Interação registrada com sucesso');
  });

  /**
   * @route GET /api/v1/clients/stats
   * @desc Estatísticas de clientes
   * @access Private
   */
  getStats = asyncHandler(async (req, res) => {
    const hierarchyContext = req.hierarchyContext;

    const stats = await ClientService.getStats(hierarchyContext);

    return ApiResponse.success(res, stats, 'Estatísticas recuperadas');
  });

  /**
   * @route POST /api/v1/clients/bulk-import
   * @desc Importar clientes em lote
   * @access Private (Admin/Manager)
   */
  bulkImport = asyncHandler(async (req, res) => {
    const { clients } = req.body;
    const userId = req.user?.id;

    if (!Array.isArray(clients) || clients.length === 0) {
      return ApiResponse.error(res, 'Array de clientes é obrigatório', 400);
    }

    const results = await ClientService.bulkImport(clients, userId);

    return ApiResponse.success(
      res,
      results,
      `Importação concluída: ${results.success.length} sucesso, ${results.errors.length} erros`
    );
  });

  /**
   * @route POST /api/v1/clients/public/register
   * @desc Cadastro público de lead (formulário do site)
   * @access Public
   */
  publicRegister = asyncHandler(async (req, res) => {
    const { message, ...clientData } = req.body;

    // Define como lead por padrão
    const leadData = {
      ...clientData,
      status: 'lead',
      client_type: clientData.client_type || 'person',
      // Se tiver mensagem, guarda em metadata
      metadata: message ? { initial_message: message } : null
    };

    // 1. Cria o lead
    const client = await ClientService.createClient(leadData);

    // 2. Adiciona na fila de distribuição (não bloqueia resposta)
    await addLeadToQueue(leadData, client.id);
    // Se fila falhar (Bull/Redis off), cron job vai processar depois

    // 3. Retorna sucesso imediatamente (não espera distribuição)
    return ApiResponse.created(
      res,
      {
        id: client.id,
        full_name: client.full_name,
        email: client.email,
        status: client.status
      },
      'Cadastro realizado com sucesso! Entraremos em contato em breve.'
    );
  });

  /**
   * @route POST /api/v1/clients/:id/accept
   * @desc Agente aceita o lead atribuído
   * @access Private (Agent)
   */
  acceptLead = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const agentId = req.user?.id;

    // Verifica se o lead está atribuído a este agente
    const client = await ClientService.getClientById(id);

    if (client.assigned_agent_id !== agentId) {
      return ApiResponse.error(res, 'Este lead não está atribuído a você', 403);
    }

    if (client.status !== 'lead') {
      return ApiResponse.error(res, 'Este cliente não é mais um lead', 400);
    }

    // Verifica se já foi aceito
    if (client.accepted_agent_id) {
      return ApiResponse.error(res, 'Este lead já foi aceito', 400);
    }

    // 1. Atualiza cliente: aceita o lead
    const updatedClient = await ClientService.acceptLead(id, agentId);

    // 2. Muda status do agente para "busy" no Redis
    try {
      await RedisService.hset(`agent:${agentId}`, {
        status: 'busy',
        current_client_id: id,
        call_started_at: new Date().toISOString(),
      });
    } catch (error) {
      logger.warn(`Não foi possível atualizar status do agente no Redis: ${error.message}`);
    }

    // 3. Registra interação automática
    await ClientService.addInteraction(id, {
      interaction_type: 'note',
      subject: 'Lead aceito',
      description: 'Lead aceito pelo agente - atendimento iniciado',
      outcome: 'successful',
      metadata: {
        from: 'lead',
        to: 'active',
        agent_status_changed_to: 'busy'
      }
    }, agentId);

    return ApiResponse.success(
      res,
      updatedClient,
      'Lead aceito com sucesso! Você está agora em atendimento (status: busy).'
    );
  });

  /**
   * @route POST /api/v1/clients/:id/reject
   * @desc Agente rejeita o lead atribuído
   * @access Private (Agent)
   */
  rejectLead = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { reason } = req.body;
    const agentId = req.user?.id;

    // Verifica se o lead está atribuído a este agente
    const client = await ClientService.getClientById(id);

    if (client.assigned_agent_id !== agentId) {
      return ApiResponse.error(res, 'Este lead não está atribuído a você', 403);
    }

    if (client.status !== 'lead') {
      return ApiResponse.error(res, 'Este cliente não é mais um lead', 400);
    }

    // Remove atribuição e volta para o pool
    const updatedClient = await ClientService.assignAgent(id, null, agentId);

    // Registra interação automática
    await ClientService.addInteraction(id, {
      interaction_type: 'note',
      subject: 'Lead rejeitado',
      description: `Lead rejeitado pelo agente${reason ? ': ' + reason : ''}`,
      outcome: 'rejected',
      metadata: { rejected_by: agentId, reason }
    }, agentId);

    // Tenta redistribuir para outro agente (adiciona na fila)
    await addLeadToQueue(
      {
        source: client.source,
        campaign: client.campaign,
        client_type: client.client_type,
        segment: client.segment
      },
      client.id
    );

    return ApiResponse.success(
      res,
      updatedClient,
      'Lead rejeitado. Será redistribuído para outro agente.'
    );
  });

  /**
   * @route POST /api/v1/clients/:id/finish-call
   * @desc Agente finaliza atendimento (volta para "available")
   * @access Private (Agent)
   */
  finishCall = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { outcome, notes } = req.body;
    const agentId = req.user?.id;

    const client = await ClientService.getClientById(id);

    // Verifica se o agente está atendendo este cliente
    if (client.accepted_agent_id !== agentId) {
      return ApiResponse.error(res, 'Você não está atendendo este cliente', 403);
    }

    // 1. Registra interação de finalização
    const interaction = await ClientService.addInteraction(id, {
      interaction_type: 'call',
      subject: 'Atendimento finalizado',
      description: notes || 'Atendimento concluído',
      outcome: outcome || 'completed',
      metadata: {
        call_ended_at: new Date().toISOString(),
        duration_calculated: true
      }
    }, agentId);

    // 2. Atualiza status do agente para "available" no Redis
    try {
      const agentData = await RedisService.hgetall(`agent:${agentId}`);
      const callStartedAt = agentData?.call_started_at;

      await RedisService.hset(`agent:${agentId}`, {
        status: 'available',
        current_client_id: null,
        call_started_at: null,
        last_call_ended_at: new Date().toISOString(),
      });

      logger.info(`[ClientController] Agente ${agentId} voltou para status "available"`);
    } catch (error) {
      logger.warn(`Não foi possível atualizar status do agente no Redis: ${error.message}`);
    }

    return ApiResponse.success(
      res,
      { client, interaction },
      'Atendimento finalizado com sucesso! Você está disponível novamente.'
    );
  });
}

export default new ClientController();
