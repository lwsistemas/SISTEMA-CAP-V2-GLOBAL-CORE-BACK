/**
 * ProviderDispatchEngine
 *
 * 🎯 RESPONSABILIDADE: Lógica pura de dispatch de eventos para provedores
 *
 * ✅ PODE:
 * - Determinar qual integração usar
 * - Validar se dispatch é permitido
 * - Calcular retry delays
 * - Determinar prioridade de envio
 * - Funções puras, zero side effects
 *
 * ❌ NÃO PODE:
 * - Acessar banco de dados
 * - Fazer HTTP requests
 * - Usar logger (exceto debug)
 * - Importar Repository/Service
 * - Ter side effects
 *
 * 📚 Referência: ARCHITECTURE-CLEAN-PATTERN.md
 */

class ProviderDispatchEngine {
  /**
   * Encontra integração que corresponde ao evento
   * @param {Array} integrations - Lista de integrações ativas
   * @param {Object} eventData - Dados do evento
   * @returns {Object|null} Integração encontrada ou null
   */
  findMatchingIntegration(integrations, eventData) {
    if (!integrations || integrations.length === 0) {
      return null;
    }

    // Busca integração por tipo de evento
    const match = integrations.find(integration => {
      // Verifica se está ativa
      if (!integration.active) {
        return false;
      }

      // Verifica se aceita este tipo de evento
      if (integration.event_types && Array.isArray(integration.event_types)) {
        return integration.event_types.includes(eventData.event_type);
      }

      // Se não especificou event_types, aceita todos
      return true;
    });

    return match || null;
  }

  /**
   * Valida se dispatch pode ser feito
   * @param {Object} integration - Integração
   * @param {Object} dispatchHistory - Histórico de dispatches recentes
   * @returns {Object} { allowed: boolean, reason: string }
   */
  canDispatch(integration, dispatchHistory = {}) {
    // 1. Verifica se está ativa
    if (!integration.active) {
      return {
        allowed: false,
        reason: 'Integration is inactive'
      };
    }

    // 2. Verifica rate limit
    const rateLimitCheck = this._checkRateLimit(
      integration.rate_limit_per_minute,
      dispatchHistory.last_minute_count || 0
    );

    if (!rateLimitCheck.allowed) {
      return rateLimitCheck;
    }

    // 3. Verifica circuit breaker (se muitas falhas recentes)
    const circuitBreakerCheck = this._checkCircuitBreaker(
      dispatchHistory.recent_failures || 0,
      dispatchHistory.total_attempts || 0
    );

    if (!circuitBreakerCheck.allowed) {
      return circuitBreakerCheck;
    }

    return {
      allowed: true,
      reason: 'OK'
    };
  }

  /**
   * Verifica rate limit
   * @private
   */
  _checkRateLimit(limit, currentCount) {
    if (!limit) {
      return { allowed: true };
    }

    if (currentCount >= limit) {
      return {
        allowed: false,
        reason: `Rate limit exceeded: ${currentCount}/${limit} per minute`
      };
    }

    return { allowed: true };
  }

  /**
   * Verifica circuit breaker (protege contra integrações quebradas)
   * @private
   */
  _checkCircuitBreaker(recentFailures, totalAttempts) {
    const FAILURE_THRESHOLD = 5; // 5 falhas seguidas
    const FAILURE_RATE_THRESHOLD = 0.8; // 80% de falhas

    // Se teve muitas falhas seguidas, abre o circuito
    if (recentFailures >= FAILURE_THRESHOLD) {
      return {
        allowed: false,
        reason: `Circuit breaker open: ${recentFailures} consecutive failures`
      };
    }

    // Se taxa de falha é muito alta, abre o circuito
    if (totalAttempts >= 10) {
      const failureRate = recentFailures / totalAttempts;
      if (failureRate >= FAILURE_RATE_THRESHOLD) {
        return {
          allowed: false,
          reason: `Circuit breaker open: ${Math.round(failureRate * 100)}% failure rate`
        };
      }
    }

    return { allowed: true };
  }

  /**
   * Calcula delay para próxima tentativa (exponential backoff)
   * @param {Number} attemptNumber - Número da tentativa (1, 2, 3...)
   * @param {Number} baseDelayMs - Delay base em millisegundos (padrão: 60000 = 1min)
   * @returns {Number} Delay em millisegundos
   */
  calculateRetryDelay(attemptNumber, baseDelayMs = 60000) {
    if (attemptNumber <= 0) {
      return 0;
    }

    // Exponential backoff: delay = base * 2^(attempt-1)
    // Tentativa 1: 1min
    // Tentativa 2: 2min
    // Tentativa 3: 4min
    // Tentativa 4: 8min
    // Tentativa 5: 16min
    const delay = baseDelayMs * Math.pow(2, attemptNumber - 1);

    // Máximo de 30 minutos
    const MAX_DELAY = 30 * 60 * 1000;
    return Math.min(delay, MAX_DELAY);
  }

  /**
   * Calcula próximo horário de retry
   * @param {Number} attemptNumber - Número da tentativa
   * @param {Date} now - Data/hora atual
   * @returns {Date} Próximo horário de retry
   */
  calculateNextRetryAt(attemptNumber, now = new Date()) {
    const delayMs = this.calculateRetryDelay(attemptNumber);
    return new Date(now.getTime() + delayMs);
  }

  /**
   * Determina se deve continuar tentando (baseado em número de tentativas)
   * @param {Number} attemptNumber - Número da tentativa atual
   * @param {Number} maxAttempts - Máximo de tentativas (padrão: 5)
   * @returns {Boolean}
   */
  shouldRetry(attemptNumber, maxAttempts = 5) {
    return attemptNumber < maxAttempts;
  }

  /**
   * Calcula prioridade de envio baseado em evento
   * @param {Object} eventData - Dados do evento
   * @returns {Number} Prioridade (1-10, onde 10 é mais prioritário)
   */
  calculatePriority(eventData) {
    let priority = 5; // Prioridade padrão

    // Eventos críticos têm prioridade alta
    const criticalEvents = [
      'client.created',
      'interaction.created',
      'payment.received',
      'contract.signed'
    ];

    if (criticalEvents.includes(eventData.event_type)) {
      priority += 3;
    }

    // Eventos antigos perdem prioridade
    if (eventData.created_at) {
      const ageHours = (Date.now() - new Date(eventData.created_at).getTime()) / (1000 * 60 * 60);

      if (ageHours > 24) {
        priority -= 2; // Mais de 1 dia: perde prioridade
      } else if (ageHours < 1) {
        priority += 1; // Menos de 1 hora: ganha prioridade
      }
    }

    // Garante que prioridade fica entre 1 e 10
    return Math.max(1, Math.min(10, priority));
  }

  /**
   * Determina se resposta HTTP indica sucesso
   * @param {Number} statusCode - Status code HTTP
   * @returns {Boolean}
   */
  isSuccessResponse(statusCode) {
    return statusCode >= 200 && statusCode < 300;
  }

  /**
   * Determina se erro é temporário (deve retry) ou permanente (desistir)
   * @param {Number} statusCode - Status code HTTP
   * @returns {Boolean} true = deve fazer retry, false = erro permanente
   */
  isRetryableError(statusCode) {
    // Erros temporários (retry)
    const retryableErrors = [
      408, // Request Timeout
      429, // Too Many Requests
      500, // Internal Server Error
      502, // Bad Gateway
      503, // Service Unavailable
      504, // Gateway Timeout
    ];

    return retryableErrors.includes(statusCode);
  }

  /**
   * Agrupa eventos por integração (para batch processing)
   * @param {Array} events - Lista de eventos
   * @param {Array} integrations - Lista de integrações
   * @returns {Object} { integration_id: [events...] }
   */
  groupEventsByIntegration(events, integrations) {
    const grouped = {};

    for (const event of events) {
      const integration = this.findMatchingIntegration(integrations, event);

      if (integration) {
        if (!grouped[integration.id]) {
          grouped[integration.id] = [];
        }
        grouped[integration.id].push(event);
      }
    }

    return grouped;
  }

  /**
   * Ordena eventos por prioridade (maior prioridade primeiro)
   * @param {Array} events - Lista de eventos
   * @returns {Array} Eventos ordenados
   */
  sortByPriority(events) {
    return [...events].sort((a, b) => {
      const priorityA = this.calculatePriority(a);
      const priorityB = this.calculatePriority(b);
      return priorityB - priorityA; // Maior prioridade primeiro
    });
  }

  /**
   * Valida dados do evento (estrutura mínima)
   * @param {Object} eventData - Dados do evento
   * @returns {Object} { valid: boolean, errors: Array }
   */
  validateEventData(eventData) {
    const errors = [];

    if (!eventData) {
      errors.push('Event data is required');
      return { valid: false, errors };
    }

    if (!eventData.event_type) {
      errors.push('event_type is required');
    }

    if (!eventData.payload || typeof eventData.payload !== 'object') {
      errors.push('payload must be an object');
    }

    if (!eventData.brand_id) {
      errors.push('brand_id is required');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Cria hash único do request para deduplicação
   * @param {String} endpoint - URL do endpoint
   * @param {Object} payload - Payload do request
   * @returns {String} Hash MD5
   */
  createRequestHash(endpoint, payload) {
    const crypto = require('crypto');
    const data = JSON.stringify({ endpoint, payload });
    return crypto.createHash('md5').update(data).digest('hex');
  }

  /**
   * Calcula estatísticas de sucesso/falha
   * @param {Array} dispatchLogs - Logs de dispatch
   * @returns {Object} Estatísticas
   */
  calculateDispatchStats(dispatchLogs) {
    const total = dispatchLogs.length;

    if (total === 0) {
      return {
        total: 0,
        success: 0,
        failed: 0,
        success_rate: 0,
        avg_response_time_ms: 0
      };
    }

    const success = dispatchLogs.filter(log => log.status === 'success').length;
    const failed = dispatchLogs.filter(log => log.status === 'failed').length;

    const responseTimes = dispatchLogs
      .filter(log => log.response_time_ms)
      .map(log => log.response_time_ms);

    const avgResponseTime = responseTimes.length > 0
      ? responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length
      : 0;

    return {
      total,
      success,
      failed,
      success_rate: (success / total) * 100,
      avg_response_time_ms: Math.round(avgResponseTime)
    };
  }
}

export default new ProviderDispatchEngine();
