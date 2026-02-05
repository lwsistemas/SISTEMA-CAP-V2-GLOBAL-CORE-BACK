import { models } from '../database/index.js';
import { Op } from 'sequelize';
import { logger } from '../Config/logger.js';
import AgentStatusService from './AgentStatusService.js';
import LeadDistributionEngine from '../Engine/LeadDistributionEngine.js';

/**
 * LeadDistributionService - REFATORADO
 *
 * Agora é um ORQUESTRADOR:
 * - Busca dados no banco (via models/repositories)
 * - Chama Engine para lógica de negócio
 * - Persiste resultado
 * - Envia notificações
 *
 * NÃO contém mais:
 * - ❌ Algoritmos de distribuição (movido para Engine)
 * - ❌ Lógica de matching (movido para Engine)
 */
class LeadDistributionService {
  /**
   * Distribui um lead automaticamente baseado nas regras configuradas
   */
  async distributeLeadToAgent(leadData, clientId) {
    try {
      logger.info(`[LeadDistribution] Iniciando distribuição para lead ${clientId}`);

      // 1. Buscar regras ativas (Repository pattern)
      const rules = await this.fetchActiveRules();

      // 2. Usar ENGINE para encontrar regra aplicável
      const rule = LeadDistributionEngine.findMatchingRule(rules, leadData);

      if (!rule) {
        logger.warn(`[LeadDistribution] Nenhuma regra encontrada para lead ${clientId}`);
        return {
          assigned: false,
          reason: 'no_rule_found',
          notifications: []
        };
      }

      logger.info(`[LeadDistribution] Regra encontrada: ${rule.rule_name} (ID: ${rule.id})`);

      // 3. Verificar se deve atribuir automaticamente
      if (!rule.auto_assign) {
        logger.info(`[LeadDistribution] Regra configurada para notificação manual`);
        const notifications = await this.sendNotifications(rule, clientId, null);

        return {
          assigned: false,
          reason: 'manual_assignment_required',
          rule: rule.rule_name,
          team_id: rule.target_team_id,
          notifications
        };
      }

      // 4. Buscar agentes do time
      const agents = await this.fetchTeamAgents(rule.target_team_id);

      if (!agents || agents.length === 0) {
        logger.warn(`[LeadDistribution] Nenhum agente no time ${rule.target_team_id}`);
        const notifications = await this.sendNotifications(rule, clientId, null);

        return {
          assigned: false,
          reason: 'no_agent_in_team',
          rule: rule.rule_name,
          team_id: rule.target_team_id,
          notifications
        };
      }

      // 5. Filtrar agentes disponíveis usando ENGINE
      const availableIds = await AgentStatusService.getAvailableAgents();
      const availableAgents = LeadDistributionEngine.filterAvailableAgents(agents, availableIds);

      if (availableAgents.length === 0) {
        logger.warn(`[LeadDistribution] Nenhum agente disponível no time ${rule.target_team_id}`);
        const notifications = await this.sendNotifications(rule, clientId, null);

        return {
          assigned: false,
          reason: 'no_agent_available',
          rule: rule.rule_name,
          team_id: rule.target_team_id,
          notifications
        };
      }

      logger.info(`[LeadDistribution] Time ${rule.target_team_id}: ${agents.length} total, ${availableAgents.length} disponíveis`);

      // 6. Coletar dados para algoritmo de distribuição
      const agentData = await this.collectAgentData(availableAgents, rule.distribution_method);

      // 7. Usar ENGINE para selecionar agente
      const selectedAgent = LeadDistributionEngine.selectAgent(
        availableAgents,
        rule.distribution_method,
        agentData
      );

      if (!selectedAgent) {
        logger.error(`[LeadDistribution] Engine não selecionou nenhum agente`);
        return {
          assigned: false,
          reason: 'selection_failed',
          rule: rule.rule_name,
          notifications: []
        };
      }

      // 8. Atribuir agente ao lead (persistência)
      await this.assignAgentToLead(clientId, selectedAgent.id, rule);

      logger.info(`[LeadDistribution] Lead ${clientId} atribuído ao agente ${selectedAgent.id} (${selectedAgent.full_name})`);

      // 9. Enviar notificações
      const notifications = await this.sendNotifications(rule, clientId, selectedAgent);

      // 10. Auto-call se configurado
      let autoCallTriggered = false;
      if (rule.enable_auto_call) {
        autoCallTriggered = await this.triggerAutoCall(clientId, selectedAgent);
      }

      return {
        assigned: true,
        rule: rule.rule_name,
        team_id: rule.target_team_id,
        agent_id: selectedAgent.id,
        agent_name: selectedAgent.full_name,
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
   * Busca regras ativas ordenadas por prioridade
   * (Repository pattern - poderia mover para LeadDistributionRepository)
   */
  async fetchActiveRules() {
    return await models.LeadDistributionRule.findAll({
      where: { is_active: true },
      order: [['priority', 'DESC'], ['id', 'ASC']],
      include: [{
        model: models.Team,
        as: 'target_team',
        attributes: ['id', 'name']
      }]
    });
  }

  /**
   * Busca agentes ativos de um time
   * (Repository pattern - poderia mover para AgentRepository)
   */
  async fetchTeamAgents(teamId) {
    return await models.User.findAll({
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
  }

  /**
   * Coleta dados dos agentes para algoritmo de distribuição
   */
  async collectAgentData(agents, method) {
    const agentIds = agents.map(a => a.id);

    switch (method) {
      case 'round_robin':
        return {
          leadCounts: await this.getLeadCounts(agentIds)
        };

      case 'least_busy':
        return {
          activityCounts: await this.getActivityCounts(agentIds)
        };

      default:
        return {};
    }
  }

  /**
   * Conta quantos leads cada agente tem atribuído
   */
  async getLeadCounts(agentIds) {
    const counts = await Promise.all(
      agentIds.map(async (agentId) => {
        const count = await models.Client.count({
          where: {
            assigned_agent_id: agentId,
            status: { [Op.in]: ['lead', 'prospect', 'negotiation'] }
          }
        });
        return { agent_id: agentId, count };
      })
    );

    return counts;
  }

  /**
   * Conta atividade recente de cada agente (últimos 7 dias)
   */
  async getActivityCounts(agentIds) {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const counts = await Promise.all(
      agentIds.map(async (agentId) => {
        const activity = await models.ClientInteraction.count({
          where: {
            created_by: agentId,
            created_at: { [Op.gte]: sevenDaysAgo }
          }
        });
        return { agent_id: agentId, activity };
      })
    );

    return counts;
  }

  /**
   * Atribui agente ao lead e registra no journey
   */
  async assignAgentToLead(clientId, agentId, rule) {
    // Atualizar lead
    await models.Client.update(
      { assigned_agent_id: agentId },
      { where: { id: clientId } }
    );

    // Criar registro no journey
    const agent = await models.User.findByPk(agentId);

    await models.ClientJourney.create({
      client_id: clientId,
      stage: 'lead',
      status: 'in_progress',
      title: 'Lead distribuído automaticamente',
      description: `Atribuído ao agente ${agent.full_name} via regra: ${rule.rule_name}`,
      notes: `Método: ${rule.distribution_method}`,
      assigned_to: agentId,
      started_at: new Date()
    });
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
   * Dispara ligação automática via VoIP
   */
  async triggerAutoCall(clientId, agent) {
    try {
      const companySettings = await models.CompanySettings.findOne();

      if (!companySettings || !companySettings.custom_settings?.has_voip_contract) {
        logger.warn('[LeadDistribution] Empresa não possui contrato VoIP');
        return false;
      }

      // TODO FASE 2: Implementar integração VoIP
      logger.info(`[LeadDistribution] Ligação automática seria disparada para lead ${clientId} e agente ${agent.id}`);

      return true;
    } catch (error) {
      logger.error('[LeadDistribution] Erro ao disparar auto-call:', error);
      return false;
    }
  }

  /**
   * Estatísticas de distribuição (usa ENGINE)
   */
  async getDistributionStats(teamId) {
    const agents = await this.fetchTeamAgents(teamId);
    const leadCounts = await this.getLeadCounts(agents.map(a => a.id));

    return LeadDistributionEngine.calculateDistributionStats(agents, leadCounts);
  }
}

export default new LeadDistributionService();
