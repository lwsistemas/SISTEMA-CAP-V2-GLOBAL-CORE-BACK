/**
 * Lead Distribution Queue
 *
 * 🎯 RESPONSABILIDADE: Fila para distribuição de leads com retry automático
 *
 * ✅ Retry exponencial: 1min, 2min, 4min, 8min, 16min
 * ✅ Fallback: Se Bull/Redis falharem, cron job pega leads órfãos
 * ✅ Logging completo
 *
 * 📚 Referência: ARCHITECTURE-CLEAN-PATTERN.md
 */

import Bull from 'bull';
import { config } from '../Config/env.js';
import { logger } from '../Config/logger.js';

/**
 * Cria queue Bull (com fallback se Redis estiver off)
 */
let leadDistributionQueue = null;

try {
  leadDistributionQueue = new Bull('lead-distribution', {
    redis: {
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password || undefined,
      maxRetriesPerRequest: 3,
      enableReadyCheck: false,
      connectTimeout: 5000,
    },
    defaultJobOptions: {
      attempts: 5, // 5 tentativas
      backoff: {
        type: 'exponential',
        delay: 60000, // Base: 1 minuto
      },
      removeOnComplete: true, // Remove jobs completos (economiza memória)
      removeOnFail: false, // Mantém jobs falhos para debug
    },
  });

  // Event: Queue pronta
  leadDistributionQueue.on('ready', () => {
    logger.info('[LeadQueue] ✅ Bull queue pronta (Redis conectado)');
  });

  // Event: Job completo
  leadDistributionQueue.on('completed', (job, result) => {
    logger.info(`[LeadQueue] ✅ Job ${job.id} completo - Lead ${job.data.clientId} distribuído para agente ${result?.agent_id}`);
  });

  // Event: Job falhou
  leadDistributionQueue.on('failed', (job, err) => {
    logger.error(`[LeadQueue] ❌ Job ${job.id} falhou (tentativa ${job.attemptsMade}/${job.opts.attempts}):`, err.message);
  });

  // Event: Job falhou após todas as tentativas
  leadDistributionQueue.on('stalled', (job) => {
    logger.warn(`[LeadQueue] ⚠️ Job ${job.id} travado (stalled) - Lead ${job.data.clientId}`);
  });

  // Event: Erro na queue
  leadDistributionQueue.on('error', (error) => {
    logger.error('[LeadQueue] ❌ Erro na queue:', error.message);
  });

  logger.info('[LeadQueue] 🚀 Lead Distribution Queue inicializada');
} catch (error) {
  logger.error('[LeadQueue] ❌ Falha ao criar queue (Redis off?):', error.message);
  logger.warn('[LeadQueue] ⚠️ Usando fallback: Cron job vai processar leads órfãos');
  leadDistributionQueue = null;
}

/**
 * Adiciona lead na fila para distribuição
 * @param {Object} leadData - Dados do lead
 * @param {Number} clientId - ID do cliente
 * @returns {Promise<Object>} Job criado ou null se falhar
 */
export async function addLeadToQueue(leadData, clientId) {
  // Se Bull/Redis estiverem off, retorna null (cron job vai processar)
  if (!leadDistributionQueue) {
    logger.warn(`[LeadQueue] ⚠️ Queue indisponível - Lead ${clientId} será processado por cron job`);
    return null;
  }

  try {
    const job = await leadDistributionQueue.add(
      {
        leadData,
        clientId,
        createdAt: new Date().toISOString(),
      },
      {
        jobId: `lead-${clientId}-${Date.now()}`, // ID único
        priority: 1, // Prioridade normal (1 = alta, 10 = baixa)
      }
    );

    logger.info(`[LeadQueue] ✅ Lead ${clientId} adicionado na fila (Job ${job.id})`);
    return job;
  } catch (error) {
    logger.error(`[LeadQueue] ❌ Erro ao adicionar lead ${clientId} na fila:`, error.message);
    return null;
  }
}

/**
 * Adiciona lead com prioridade alta (ex: lead VIP)
 */
export async function addLeadToQueueHighPriority(leadData, clientId) {
  if (!leadDistributionQueue) {
    return null;
  }

  try {
    const job = await leadDistributionQueue.add(
      {
        leadData,
        clientId,
        createdAt: new Date().toISOString(),
      },
      {
        jobId: `lead-priority-${clientId}-${Date.now()}`,
        priority: 0, // Prioridade máxima
      }
    );

    logger.info(`[LeadQueue] 🔥 Lead VIP ${clientId} adicionado com prioridade alta (Job ${job.id})`);
    return job;
  } catch (error) {
    logger.error(`[LeadQueue] ❌ Erro ao adicionar lead VIP ${clientId}:`, error.message);
    return null;
  }
}

/**
 * Obtém estatísticas da fila
 */
export async function getQueueStats() {
  if (!leadDistributionQueue) {
    return {
      available: false,
      waiting: 0,
      active: 0,
      completed: 0,
      failed: 0,
    };
  }

  try {
    const [waiting, active, completed, failed] = await Promise.all([
      leadDistributionQueue.getWaitingCount(),
      leadDistributionQueue.getActiveCount(),
      leadDistributionQueue.getCompletedCount(),
      leadDistributionQueue.getFailedCount(),
    ]);

    return {
      available: true,
      waiting,
      active,
      completed,
      failed,
    };
  } catch (error) {
    logger.error('[LeadQueue] ❌ Erro ao obter stats da fila:', error.message);
    return {
      available: false,
      waiting: 0,
      active: 0,
      completed: 0,
      failed: 0,
    };
  }
}

/**
 * Limpa jobs completos e falhos antigos (manutenção)
 */
export async function cleanQueue() {
  if (!leadDistributionQueue) {
    return;
  }

  try {
    // Remove jobs completos com mais de 1 hora
    await leadDistributionQueue.clean(60 * 60 * 1000, 'completed');

    // Remove jobs falhos com mais de 24 horas
    await leadDistributionQueue.clean(24 * 60 * 60 * 1000, 'failed');

    logger.info('[LeadQueue] 🧹 Limpeza da fila concluída');
  } catch (error) {
    logger.error('[LeadQueue] ❌ Erro ao limpar fila:', error.message);
  }
}

export default leadDistributionQueue;
