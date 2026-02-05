import { models } from '../database/index.js';
import { Op } from 'sequelize';
import { logger } from '../Config/logger.js';
import { NotFoundError } from '../exceptions/index.js';
import AgentStatusService from './AgentStatusService.js';

class LeadDistributionService {
  /**
   * Distribui um lead automaticamente baseado nas regras configuradas
   * @param {Object} leadData - Dados do lead (source, campaign, client_type, segment)
   * @param {Number} clientId - ID do cliente criado
   * @returns {Object} - { rule, team, agent, method }
   */
  async distributeLeadToAgent(leadData, clientId) {
    try {
      logger.info(`[LeadDistribution] Iniciando distribuição para lead ${clientId}`);

      // 1. Buscar regra aplicável (ordenado por prioridade)
      const rule = await this.findMatchingRule(leadData);

      if (!rule) {
        logger.warn(`[LeadDistribution] Nenhuma regra encontrada para lead ${clientId}`);
        return {
          assigned: false,
          reason: 'no_rule_found',
          notifications: []
        };
      }

      logger.info(`[LeadDistribution] Regra encontrada: ${rule.rule_name} (ID: ${rule.id})`);

      // 2. Verificar se deve atribuir automaticamente
      if (!rule.auto_assign) {
        logger.info(`[LeadDistribution] Regra configurada para notificação manual`);

        // Apenas notifica, não atribui
        const notifications = await this.sendNotifications(rule, clientId, null);

        return {
          assigned: false,
          reason: 'manual_assignment_required',
          rule: rule.rule_name,
          team_id: rule.target_team_id,
          notifications
        };
      }

      // 3. Buscar agente disponível no time
      const agent = await this.selectAgent(rule.target_team_id, rule.distribution_method);

      if (!agent) {
        logger.warn(`[LeadDistribution] Nenhum agente disponível no time ${rule.target_team_id}`);

        // Notifica gerente que não há agente disponível
        const notifications = await this.sendNotifications(rule, clientId, null);

        return {
          assigned: false,
          reason: 'no_agent_available',
          rule: rule.rule_name,
          team_id: rule.target_team_id,
          notifications
        };
      }

      // 4. Atribuir agente ao lead
      await models.Client.update(
        { assigned_agent_id: agent.id },
        { where: { id: clientId } }
      );

      // 5. Criar registro no journey
      await models.ClientJourney.create({
        client_id: clientId,
        stage: 'lead',
        status: 'in_progress',
        title: 'Lead distribuído automaticamente',
        description: `Atribuído ao agente ${agent.full_name} via regra: ${rule.rule_name}`,
        notes: `Método: ${rule.distribution_method}`,
        assigned_to: agent.id,
        started_at: new Date()
      });

      logger.info(`[LeadDistribution] Lead ${clientId} atribuído ao agente ${agent.id} (${agent.full_name})`);

      // 6. Enviar notificações
      const notifications = await this.sendNotifications(rule, clientId, agent);

      // 7. FASE 2: Se VoIP habilitado e empresa tem contrato, dispara ligação
      let autoCallTriggered = false;
      if (rule.enable_auto_call) {
        autoCallTriggered = await this.triggerAutoCall(clientId, agent);
      }

      return {
        assigned: true,
        rule: rule.rule_name,
        team_id: rule.target_team_id,
        agent_id: agent.id,
        agent_name: agent.full_name,
        distribution_method: rule.distribution_method,
        notifications,
        auto_call_triggered: autoCallTriggered
      };

    } catch (error) {
      logger.error('[LeadDistribution] Erro ao distribuir lead:', error);
      throw error;
    }
  }

  /**
   * Busca regra aplicável ao lead (por prioridade)
   */
  async findMatchingRule(leadData) {
    const rules = await models.LeadDistributionRule.findAll({
      where: { is_active: true },
      order: [['priority', 'DESC'], ['id', 'ASC']],
      include: [{
        model: models.Team,
        as: 'target_team',
        attributes: ['id', 'name']
      }]
    });

    // Retorna primeira regra que atende às condições
    for (const rule of rules) {
      if (rule.matchesLead(leadData)) {
        return rule;
      }
    }

    return null;
  }

  /**
   * Seleciona agente baseado no método de distribuição
   * NOVO: Verifica disponibilidade no Redis antes de atribuir
   */
  async selectAgent(teamId, method) {
    // Buscar agentes ativos do time
    const agents = await models.User.findAll({
      where: { status: 'active' },
      include: [{
        model: models.AgentProfile,
        as: 'agent_profile',
        where: {
          team_id: teamId,
          status: 'active'
        },
        required: true
      }]
    });

    if (!agents || agents.length === 0) {
      return null;
    }

    // ⭐ FILTRAR APENAS AGENTES DISPONÍVEIS NO REDIS
    const availableIds = await AgentStatusService.getAvailableAgents();

    const availableAgents = agents.filter(agent =>
      availableIds.includes(agent.id)
    );

    // Se nenhum agente disponível no Redis, tenta selecionar qualquer um
    const agentsToSelect = availableAgents.length > 0 ? availableAgents : agents;

    logger.info(`[LeadDistribution] Time ${teamId}: ${agents.length} agentes total, ${availableAgents.length} disponíveis no Redis`);

    switch (method) {
      case 'round_robin':
        return await this.selectRoundRobin(agentsToSelect);

      case 'least_busy':
        return await this.selectLeastBusy(agentsToSelect);

      case 'random':
        return agentsToSelect[Math.floor(Math.random() * agentsToSelect.length)];

      default:
        return agentsToSelect[0];
    }
  }

  /**
   * Seleção Round Robin (distribui igualmente)
   */
  async selectRoundRobin(agents) {
    // Conta quantos leads cada agente tem atribuído
    const agentCounts = await Promise.all(
      agents.map(async (agent) => {
        const count = await models.Client.count({
          where: {
            assigned_agent_id: agent.id,
            status: { [Op.in]: ['lead', 'prospect', 'negotiation'] }
          }
        });
        return { agent, count };
      })
    );

    // Retorna agente com menor número de leads
    agentCounts.sort((a, b) => a.count - b.count);
    return agentCounts[0].agent;
  }

  /**
   * Seleção Least Busy (menos ocupado - considera interações recentes)
   */
  async selectLeastBusy(agents) {
    // Conta interações dos últimos 7 dias
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const agentActivity = await Promise.all(
      agents.map(async (agent) => {
        const interactionCount = await models.ClientInteraction.count({
          where: {
            created_by: agent.id,
            created_at: { [Op.gte]: sevenDaysAgo }
          }
        });
        return { agent, activity: interactionCount };
      })
    );

    // Retorna agente com menos atividade recente
    agentActivity.sort((a, b) => a.activity - b.activity);
    return agentActivity[0].agent;
  }

  /**
   * Envia notificações conforme configuração da regra
   */
  async sendNotifications(rule, clientId, agent) {
    const notifications = [];

    try {
      const client = await models.Client.findByPk(clientId, {
        attributes: ['id', 'full_name', 'email', 'phone', 'source', 'campaign']
      });

      // Notificar agente
      if (rule.notify_agent && agent) {
        // TODO: Implementar WebSocket/Push Notification
        // io.to(`user:${agent.id}`).emit('new_lead_assigned', { client });

        logger.info(`[Notification] Agente ${agent.id} notificado sobre lead ${clientId}`);
        notifications.push({
          type: 'agent',
          user_id: agent.id,
          sent: true
        });
      }

      // Notificar gerente
      if (rule.notify_manager) {
        const team = await models.Team.findByPk(rule.target_team_id, {
          include: [{
            model: models.User,
            as: 'manager',
            attributes: ['id', 'full_name', 'email']
          }]
        });

        if (team && team.manager) {
          // TODO: Implementar WebSocket/Push Notification
          // io.to(`user:${team.manager.id}`).emit('new_lead_team', { client, agent });

          logger.info(`[Notification] Gerente ${team.manager.id} notificado sobre lead ${clientId}`);
          notifications.push({
            type: 'manager',
            user_id: team.manager.id,
            sent: true
          });
        }
      }

      return notifications;
    } catch (error) {
      logger.error('[LeadDistribution] Erro ao enviar notificações:', error);
      return notifications;
    }
  }

  /**
   * FASE 2: Dispara ligação automática via VoIP
   */
  async triggerAutoCall(clientId, agent) {
    try {
      // Verifica se empresa tem contrato VoIP
      const companySettings = await models.CompanySettings.findOne();

      if (!companySettings || !companySettings.custom_settings?.has_voip_contract) {
        logger.warn('[LeadDistribution] Empresa não possui contrato VoIP');
        return false;
      }

      // TODO FASE 2: Implementar integração VoIP
      // const voipService = new VoIPService();
      // await voipService.makeCall(agent.phone, client.phone, clientId);

      logger.info(`[LeadDistribution] Ligação automática seria disparada para lead ${clientId} e agente ${agent.id}`);

      return true;
    } catch (error) {
      logger.error('[LeadDistribution] Erro ao disparar auto-call:', error);
      return false;
    }
  }
}

export default new LeadDistributionService();
