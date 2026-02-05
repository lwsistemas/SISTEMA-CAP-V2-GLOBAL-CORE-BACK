import ClientRepository from '../Repositories/ClientRepository.js';
import InteractionService from './InteractionService.js';
import { ConflictError, ValidationError, NotFoundError, BadRequestError } from '../exceptions/ApiError.js';
import { isEmail, isCPF, isCNPJ } from '../utils/validators.js';
import { models } from '../database/index.js';
import { logger } from '../Config/logger.js';

export class ClientService {
  constructor(clientRepository) {
    this.clientRepository = clientRepository;
  }

  /**
   * Listar todos os clientes com filtros
   */
  async getAllClients(filters, hierarchyContext) {
    return this.clientRepository.findAll({ ...filters, hierarchyContext });
  }

  /**
   * Buscar cliente por ID
   */
  async getClientById(id) {
    return this.clientRepository.findById(id);
  }

  /**
   * Criar novo cliente
   */
  async createClient(clientData) {
    // Validações
    if (!isEmail(clientData.email)) {
      throw new ValidationError('Email inválido');
    }

    // Validar CPF ou CNPJ baseado no tipo
    if (clientData.client_type === 'person') {
      if (clientData.cpf && !isCPF(clientData.cpf)) {
        throw new ValidationError('CPF inválido');
      }
    } else if (clientData.client_type === 'company') {
      if (clientData.cnpj && !isCNPJ(clientData.cnpj)) {
        throw new ValidationError('CNPJ inválido');
      }
    }

    // Verificar duplicidade de email
    const existingEmail = await this.clientRepository.findByEmail(clientData.email);
    if (existingEmail) {
      throw new ConflictError('Email já cadastrado');
    }

    // Verificar duplicidade de CPF
    if (clientData.cpf) {
      const existingCPF = await this.clientRepository.findByCPF(clientData.cpf);
      if (existingCPF) {
        throw new ConflictError('CPF já cadastrado');
      }
    }

    // Verificar duplicidade de CNPJ
    if (clientData.cnpj) {
      const existingCNPJ = await this.clientRepository.findByCNPJ(clientData.cnpj);
      if (existingCNPJ) {
        throw new ConflictError('CNPJ já cadastrado');
      }
    }

    // Validar agente atribuído se fornecido
    if (clientData.assigned_agent_id) {
      const agent = await models.User.findByPk(clientData.assigned_agent_id);
      if (!agent) {
        throw new NotFoundError('Agente não encontrado');
      }
    }

    // Definir data de primeiro contato se não fornecida
    if (!clientData.first_contact_at) {
      clientData.first_contact_at = new Date();
    }

    const client = await this.clientRepository.create(clientData);

    // Criar registro inicial no journey
    const initialStage = this._mapStatusToJourneyStage(clientData.status || 'lead');
    await models.ClientJourney.create({
      client_id: client.id,
      stage: initialStage,
      status: 'in_progress',
      title: 'Cliente criado no sistema',
      description: 'Registro inicial de cliente',
      assigned_to: clientData.assigned_agent_id || null,
      started_at: new Date()
    });

    logger.info(`[ClientService] Cliente criado: ${client.id} - ${client.full_name}`);

    return this.clientRepository.findById(client.id);
  }

  /**
   * Atualizar cliente
   */
  async updateClient(id, clientData) {
    // Validações
    if (clientData.email && !isEmail(clientData.email)) {
      throw new ValidationError('Email inválido');
    }

    if (clientData.cpf && !isCPF(clientData.cpf)) {
      throw new ValidationError('CPF inválido');
    }

    if (clientData.cnpj && !isCNPJ(clientData.cnpj)) {
      throw new ValidationError('CNPJ inválido');
    }

    // Verificar duplicidade de email
    if (clientData.email) {
      const existingEmail = await this.clientRepository.findByEmail(clientData.email);
      if (existingEmail && existingEmail.id !== parseInt(id)) {
        throw new ConflictError('Email já cadastrado');
      }
    }

    // Verificar duplicidade de CPF
    if (clientData.cpf) {
      const existingCPF = await this.clientRepository.findByCPF(clientData.cpf);
      if (existingCPF && existingCPF.id !== parseInt(id)) {
        throw new ConflictError('CPF já cadastrado');
      }
    }

    // Verificar duplicidade de CNPJ
    if (clientData.cnpj) {
      const existingCNPJ = await this.clientRepository.findByCNPJ(clientData.cnpj);
      if (existingCNPJ && existingCNPJ.id !== parseInt(id)) {
        throw new ConflictError('CNPJ já cadastrado');
      }
    }

    return this.clientRepository.update(id, clientData);
  }

  /**
   * Deletar cliente (soft delete)
   */
  async deleteClient(id) {
    return this.clientRepository.delete(id);
  }

  /**
   * Mapear status do cliente para stage do journey
   */
  _mapStatusToJourneyStage(status) {
    const statusMap = {
      'lead': 'lead',
      'prospect': 'prospect',
      'negotiation': 'negotiation',
      'customer': 'customer',
      'active': 'customer',
      'at_risk': 'churn_prevention',
      'inactive': 'churn_prevention',
      'churned': 'win_back',
      'win_back': 'win_back',
      'reactivated': 'retention'
    };
    return statusMap[status] || 'lead';
  }

  /**
   * Atualizar status do cliente
   */
  async updateStatus(id, newStatus, userId = null) {
    const client = await this.clientRepository.findById(id);
    const oldStatus = client.status;

    // Atualizar status
    await this.clientRepository.updateStatus(id, newStatus);

    // Mapear status para stage válido do journey
    const journeyStage = this._mapStatusToJourneyStage(newStatus);

    // Registrar no journey
    await models.ClientJourney.create({
      client_id: id,
      stage: journeyStage,
      status: 'in_progress',
      title: 'Status alterado',
      description: `Status alterado de ${oldStatus} para ${newStatus}`,
      assigned_to: client.assigned_agent_id || userId,
      started_at: new Date()
    });

    // Atualizar datas especiais
    if (newStatus === 'customer' && !client.converted_at) {
      await this.clientRepository.update(id, { converted_at: new Date() });
    }

    if (newStatus === 'churned' && !client.churned_at) {
      await this.clientRepository.update(id, { churned_at: new Date() });
    }

    if (newStatus === 'reactivated') {
      await this.clientRepository.update(id, { reactivated_at: new Date() });
    }

    logger.info(`[ClientService] Status do cliente ${id} alterado: ${oldStatus} → ${newStatus}`);

    return this.clientRepository.findById(id);
  }

  /**
   * Agente aceita o lead (botão ATENDER)
   * - Define accepted_agent_id e accepted_at
   * - Muda status para "active"
   * - Agente fica "busy" (feito no Controller via Redis)
   */
  async acceptLead(clientId, agentId) {
    const client = await this.clientRepository.findById(clientId);

    if (client.status !== 'lead') {
      throw new BadRequestError('Este cliente não é mais um lead');
    }

    if (client.accepted_agent_id) {
      throw new BadRequestError('Este lead já foi aceito');
    }

    if (client.assigned_agent_id !== agentId) {
      throw new BadRequestError('Este lead não está atribuído a você');
    }

    // Atualiza: aceita o lead e muda status
    const now = new Date();
    await this.clientRepository.update(clientId, {
      accepted_agent_id: agentId,
      accepted_at: now,
      status: 'active',
    });

    // Registrar no journey
    await models.ClientJourney.create({
      client_id: clientId,
      stage: 'prospect',
      status: 'in_progress',
      title: 'Lead aceito',
      description: `Agente ${agentId} aceitou o lead e iniciou atendimento`,
      assigned_to: agentId,
      started_at: now,
    });

    logger.info(`[ClientService] Lead ${clientId} aceito pelo agente ${agentId}`);

    return this.clientRepository.findById(clientId);
  }

  /**
   * Atribuir agente ao cliente
   */
  async assignAgent(id, agentId, userId = null) {
    // Validar se agente existe
    const agent = await models.User.findByPk(agentId, {
      include: [{ association: 'agent_profile' }]
    });

    if (!agent || !agent.agent_profile) {
      throw new NotFoundError('Agente não encontrado');
    }

    const client = await this.clientRepository.findById(id);
    const oldAgentId = client.assigned_agent_id;

    // Atribuir agente
    await this.clientRepository.assignAgent(id, agentId);

    // Registrar no journey
    const journeyStage = this._mapStatusToJourneyStage(client.status || 'lead');
    await models.ClientJourney.create({
      client_id: id,
      stage: journeyStage,
      status: 'in_progress',
      title: 'Agente atribuído',
      description: oldAgentId
        ? `Agente alterado de ${oldAgentId} para ${agent.full_name}`
        : `Agente ${agent.full_name} atribuído`,
      assigned_to: agentId,
      started_at: new Date()
    });

    logger.info(`[ClientService] Agente ${agentId} atribuído ao cliente ${id}`);

    return this.clientRepository.findById(id);
  }

  /**
   * Buscar clientes sem agente
   */
  async getUnassignedClients({ page, limit }) {
    return this.clientRepository.findUnassigned({ page, limit });
  }

  /**
   * Buscar histórico do cliente (journey)
   */
  async getClientHistory(id) {
    const client = await this.clientRepository.findById(id);

    const journey = await models.ClientJourney.findAll({
      where: { client_id: id },
      order: [['created_at', 'DESC']],
      include: [
        {
          model: models.User,
          as: 'performer',
          attributes: ['id', 'full_name', 'email'],
          required: false
        }
      ]
    });

    return {
      client: {
        id: client.id,
        full_name: client.full_name,
        email: client.email,
        status: client.status
      },
      history: journey
    };
  }

  /**
   * Adicionar interação
   * REFATORADO: Agora usa InteractionService para garantir sincronização automática com journey
   */
  async addInteraction(clientId, interactionData, userId) {
    // Preparar dados no formato do InteractionService
    const data = {
      client_id: clientId,
      type: interactionData.interaction_type || interactionData.type,
      direction: interactionData.direction || 'outbound',
      subject: interactionData.subject,
      description: interactionData.description,
      outcome: interactionData.outcome,
      duration_minutes: interactionData.duration_minutes,
      scheduled_at: interactionData.scheduled_at,
      completed_at: interactionData.completed_at || new Date(),
      next_followup_at: interactionData.follow_up_date || interactionData.next_followup_at,
      metadata: {
        ...interactionData.metadata,
        sentiment: interactionData.sentiment,
        recording_url: interactionData.recording_url,
        attachments: interactionData.attachments,
      },
    };

    // Usar InteractionService que já replica automaticamente para journey
    const user = { id: userId, role: 'agent' }; // Contexto mínimo necessário
    const interaction = await InteractionService.createInteraction(data, user);

    logger.info(`[ClientService] Interação adicionada ao cliente ${clientId} via InteractionService`);

    return interaction;
  }

  /**
   * Estatísticas de clientes
   */
  async getStats(hierarchyContext) {
    return this.clientRepository.getStats(hierarchyContext);
  }

  /**
   * Importar clientes em lote
   */
  async bulkImport(clientsData, userId) {
    const results = {
      success: [],
      errors: []
    };

    for (const clientData of clientsData) {
      try {
        const client = await this.createClient({
          ...clientData,
          created_by_user_id: userId
        });
        results.success.push({
          row: clientData._rowIndex || null,
          clientId: client.id,
          name: client.full_name
        });
      } catch (error) {
        results.errors.push({
          row: clientData._rowIndex || null,
          data: clientData,
          error: error.message
        });
      }
    }

    logger.info(`[ClientService] Importação em lote: ${results.success.length} sucesso, ${results.errors.length} erros`);

    return results;
  }
}

export default new ClientService(ClientRepository);
