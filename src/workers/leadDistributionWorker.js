/**
 * Lead Distribution Worker
 *
 * 🎯 RESPONSABILIDADE: Processa jobs da fila de distribuição de leads
 *
 * ✅ Processa jobs em background
 * ✅ Retry automático (Bull cuida disso)
 * ✅ Logging completo
 *
 * 📚 Referência: ARCHITECTURE-CLEAN-PATTERN.md
 */

import leadDistributionQueue from '../queues/leadDistributionQueue.js';
import LeadDistributionService from '../Service/LeadDistributionService.js';
import { logger } from '../Config/logger.js';

/**
 * Processa job de distribuição de lead
 */
async function processLeadDistribution(job) {
  const { leadData, clientId } = job.data;

  logger.info(`[LeadWorker] 🔄 Processando lead ${clientId} (Job ${job.id}, tentativa ${job.attemptsMade + 1}/${job.opts.attempts})`);

  try {
    // Chama Service para distribuir lead
    const result = await LeadDistributionService.distributeLeadToAgent(leadData, clientId);

    if (!result || !result.assigned) {
      // Não conseguiu distribuir (sem agentes disponíveis, sem regras, etc)
      logger.warn(`[LeadWorker] ⚠️ Lead ${clientId} não foi distribuído: ${result?.reason || 'unknown'}`);

      // Retorna resultado mas não falha o job (não deve retry)
      return {
        success: false,
        skipped: true,
        reason: result?.reason || 'no_assignment',
        clientId,
      };
    }

    logger.info(`[LeadWorker] ✅ Lead ${clientId} distribuído com sucesso para agente ${result.agent_id || 'N/A'}`);

    return {
      success: true,
      agent_id: result.agent_id,
      rule: result.rule,
      team_id: result.team_id,
      clientId,
    };
  } catch (error) {
    logger.error(`[LeadWorker] ❌ Erro ao processar lead ${clientId}:`, error);

    // Re-throw error para Bull fazer retry
    throw new Error(`Failed to distribute lead ${clientId}: ${error.message}`);
  }
}

/**
 * Registra processor da queue
 */
if (leadDistributionQueue) {
  leadDistributionQueue.process(5, processLeadDistribution); // Processa até 5 jobs em paralelo

  logger.info('[LeadWorker] 🚀 Lead Distribution Worker iniciado (processando até 5 jobs em paralelo)');
} else {
  logger.warn('[LeadWorker] ⚠️ Worker não iniciado (Bull/Redis indisponível) - Usando fallback via cron');
}

export default processLeadDistribution;
