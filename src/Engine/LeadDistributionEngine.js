/**
 * LeadDistributionEngine - Motor de Distribuição de Leads
 *
 * Responsabilidades:
 * - Algoritmos de distribuição (Round Robin, Least Busy, Random)
 * - Lógica de matching de regras
 * - Lógica de disponibilidade de agentes
 *
 * O QUE ESTE ENGINE NÃO FAZ:
 * - ❌ Acesso ao banco (Repository faz isso)
 * - ❌ Orquestração complexa (Service faz isso)
 * - ❌ Notificações (Service faz isso)
 *
 * Princípios:
 * - Funções puras (dado entrada X, sempre retorna Y)
 * - Testável isoladamente (sem dependências externas)
 * - Reutilizável (pode ser usado em outros contextos)
 */

class LeadDistributionEngine {
  /**
   * Encontra a primeira regra que atende às condições do lead
   * @param {Array} rules - Lista de regras ordenadas por prioridade
   * @param {Object} leadData - Dados do lead (source, campaign, client_type, segment)
   * @returns {Object|null} - Regra encontrada ou null
   */
  findMatchingRule(rules, leadData) {
    if (!rules || rules.length === 0) {
      return null;
    }

    for (const rule of rules) {
      if (this.ruleMatchesLead(rule, leadData)) {
        return rule;
      }
    }

    return null;
  }

  /**
   * Verifica se uma regra atende às condições do lead
   * @param {Object} rule - Regra de distribuição
   * @param {Object} leadData - Dados do lead
   * @returns {Boolean}
   */
  ruleMatchesLead(rule, leadData) {
    // Source
    if (rule.source_filter && rule.source_filter !== leadData.source) {
      return false;
    }

    // Campaign
    if (rule.campaign_filter && rule.campaign_filter !== leadData.campaign) {
      return false;
    }

    // Client Type
    if (rule.client_type_filter && rule.client_type_filter !== leadData.client_type) {
      return false;
    }

    // Segment
    if (rule.segment_filter && rule.segment_filter !== leadData.segment) {
      return false;
    }

    return true;
  }

  /**
   * Filtra agentes disponíveis baseado em status do Redis
   * @param {Array} agents - Lista de agentes do time
   * @param {Array} availableAgentIds - IDs dos agentes disponíveis no Redis
   * @returns {Array} - Agentes disponíveis
   */
  filterAvailableAgents(agents, availableAgentIds) {
    if (!availableAgentIds || availableAgentIds.length === 0) {
      return agents; // Fallback: retorna todos se Redis não responder
    }

    return agents.filter(agent => availableAgentIds.includes(agent.id));
  }

  /**
   * Seleciona agente baseado no método de distribuição
   * @param {Array} agents - Lista de agentes elegíveis
   * @param {String} method - Método (round_robin, least_busy, random)
   * @param {Object} agentData - Dados adicionais (contagem de leads, atividade)
   * @returns {Object|null} - Agente selecionado
   */
  selectAgent(agents, method, agentData = {}) {
    if (!agents || agents.length === 0) {
      return null;
    }

    switch (method) {
      case 'round_robin':
        return this.selectRoundRobin(agents, agentData.leadCounts || []);

      case 'least_busy':
        return this.selectLeastBusy(agents, agentData.activityCounts || []);

      case 'random':
        return this.selectRandom(agents);

      default:
        return agents[0]; // Primeiro da lista
    }
  }

  /**
   * Round Robin: Seleciona agente com menos leads atribuídos
   * @param {Array} agents - Lista de agentes
   * @param {Array} leadCounts - [{agent_id, count}]
   * @returns {Object}
   */
  selectRoundRobin(agents, leadCounts) {
    if (leadCounts.length === 0) {
      return agents[0]; // Fallback
    }

    // Criar mapa de contagem
    const countMap = leadCounts.reduce((map, item) => {
      map[item.agent_id] = item.count;
      return map;
    }, {});

    // Encontrar agente com menor contagem
    let minAgent = agents[0];
    let minCount = countMap[minAgent.id] || 0;

    for (const agent of agents) {
      const count = countMap[agent.id] || 0;
      if (count < minCount) {
        minCount = count;
        minAgent = agent;
      }
    }

    return minAgent;
  }

  /**
   * Least Busy: Seleciona agente com menos atividade recente
   * @param {Array} agents - Lista de agentes
   * @param {Array} activityCounts - [{agent_id, activity}]
   * @returns {Object}
   */
  selectLeastBusy(agents, activityCounts) {
    if (activityCounts.length === 0) {
      return agents[0]; // Fallback
    }

    // Criar mapa de atividade
    const activityMap = activityCounts.reduce((map, item) => {
      map[item.agent_id] = item.activity;
      return map;
    }, {});

    // Encontrar agente com menos atividade
    let minAgent = agents[0];
    let minActivity = activityMap[minAgent.id] || 0;

    for (const agent of agents) {
      const activity = activityMap[agent.id] || 0;
      if (activity < minActivity) {
        minActivity = activity;
        minAgent = agent;
      }
    }

    return minAgent;
  }

  /**
   * Random: Seleciona agente aleatoriamente
   * @param {Array} agents - Lista de agentes
   * @returns {Object}
   */
  selectRandom(agents) {
    const randomIndex = Math.floor(Math.random() * agents.length);
    return agents[randomIndex];
  }

  /**
   * Calcula estatísticas de distribuição
   * @param {Array} agents - Lista de agentes
   * @param {Array} leadCounts - Contagem de leads por agente
   * @returns {Object} - Estatísticas
   */
  calculateDistributionStats(agents, leadCounts) {
    if (!agents || agents.length === 0) {
      return {
        total_agents: 0,
        total_leads: 0,
        avg_per_agent: 0,
        max_per_agent: 0,
        min_per_agent: 0,
        balance_score: 0 // 0-100 (100 = perfeitamente balanceado)
      };
    }

    const countMap = leadCounts.reduce((map, item) => {
      map[item.agent_id] = item.count;
      return map;
    }, {});

    const counts = agents.map(agent => countMap[agent.id] || 0);
    const total = counts.reduce((sum, count) => sum + count, 0);
    const avg = total / agents.length;
    const max = Math.max(...counts);
    const min = Math.min(...counts);

    // Balance score: quanto mais próximo de 100, mais balanceado
    const variance = counts.reduce((sum, count) => sum + Math.pow(count - avg, 2), 0) / agents.length;
    const stdDev = Math.sqrt(variance);
    const balanceScore = avg > 0 ? Math.max(0, 100 - (stdDev / avg) * 100) : 100;

    return {
      total_agents: agents.length,
      total_leads: total,
      avg_per_agent: Math.round(avg * 100) / 100,
      max_per_agent: max,
      min_per_agent: min,
      balance_score: Math.round(balanceScore)
    };
  }

  /**
   * Valida se um agente pode receber mais leads (capacity)
   * @param {Object} agent - Agente
   * @param {Number} currentLeads - Leads atuais do agente
   * @param {Number} maxCapacity - Capacidade máxima (opcional)
   * @returns {Boolean}
   */
  canReceiveMore(agent, currentLeads, maxCapacity = null) {
    if (!agent) return false;

    // Se agente está inativo
    if (agent.status !== 'active') {
      return false;
    }

    // Se tem capacidade máxima definida
    if (maxCapacity && currentLeads >= maxCapacity) {
      return false;
    }

    // Se agente tem capacidade própria definida
    if (agent.max_leads && currentLeads >= agent.max_leads) {
      return false;
    }

    return true;
  }

  /**
   * Prioriza agentes baseado em critérios
   * @param {Array} agents - Lista de agentes
   * @param {Object} criteria - Critérios de priorização
   * @returns {Array} - Agentes ordenados por prioridade
   */
  prioritizeAgents(agents, criteria = {}) {
    const scored = agents.map(agent => {
      let score = 0;

      // Pontuação por seniority
      if (criteria.prioritize_senior && agent.seniority) {
        const seniorityScores = {
          junior: 1,
          pleno: 2,
          senior: 3,
          master: 4
        };
        score += (seniorityScores[agent.seniority] || 1) * 10;
      }

      // Pontuação por performance
      if (criteria.prioritize_performance && agent.performance_score) {
        score += agent.performance_score;
      }

      // Pontuação por especialização
      if (criteria.segment && agent.specializations) {
        if (agent.specializations.includes(criteria.segment)) {
          score += 50;
        }
      }

      return { agent, score };
    });

    // Ordenar por score decrescente
    scored.sort((a, b) => b.score - a.score);

    return scored.map(item => item.agent);
  }
}

export default new LeadDistributionEngine();
