/**
 * Orphan Leads Processor (Cron Job)
 *
 * 🎯 RESPONSABILIDADE: Processa leads órfãos (fallback se Bull falhar)
 *
 * ✅ Roda a cada 5 minutos
 * ✅ Pega leads sem agente (assigned_agent_id = null)
 * ✅ Tenta redistribuir automaticamente
 * ✅ Fallback se Bull/Redis estiverem off
 *
 * 📚 Referência: ARCHITECTURE-CLEAN-PATTERN.md
 */

import cron from 'node-cron';
import { models } from '../database/index.js';
import { Op } from 'sequelize';
import LeadDistributionService from '../Service/LeadDistributionService.js';
import { logger } from '../Config/logger.js';

/**
 * Processa leads órfãos (sem agente atribuído)
 */
async function processOrphanLeads() {
  try {
    logger.info('[OrphanLeads] 🔍 Buscando leads órfãos...');

    // Busca leads criados nas últimas 2 horas que ainda não têm agente
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);

    const orphanLeads = await models.Client.findAll({
      where: {
        assigned_agent_id: null,
        status: 'lead',
        created_at: {
          [Op.gte]: twoHoursAgo,
        },
      },
      order: [['created_at', 'ASC']], // Mais antigos primeiro
      limit: 50, // Processa até 50 por vez (evita sobrecarga)
    });

    if (orphanLeads.length === 0) {
      logger.info('[OrphanLeads] ✅ Nenhum lead órfão encontrado');
      return {
        processed: 0,
        success: 0,
        failed: 0,
      };
    }

    logger.info(`[OrphanLeads] 📋 Encontrados ${orphanLeads.length} leads órfãos - iniciando redistribuição...`);

    let successCount = 0;
    let failedCount = 0;

    for (const lead of orphanLeads) {
      try {
        const result = await LeadDistributionService.distributeLeadToAgent(
          {
            source: lead.source,
            campaign: lead.campaign,
            client_type: lead.client_type,
            segment: lead.segment,
          },
          lead.id
        );

        if (result && result.assigned) {
          successCount++;
          logger.info(`[OrphanLeads] ✅ Lead ${lead.id} redistribuído para agente ${result.agent_id}`);
        } else {
          failedCount++;
          logger.warn(`[OrphanLeads] ⚠️ Lead ${lead.id} não pode ser redistribuído: ${result?.reason || 'unknown'}`);
        }
      } catch (error) {
        failedCount++;
        logger.error(`[OrphanLeads] ❌ Erro ao redistribuir lead ${lead.id}:`, error.message);
      }

      // Pequeno delay entre processamentos (evita sobrecarga)
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    logger.info(`[OrphanLeads] ✅ Processamento concluído: ${successCount} sucesso, ${failedCount} falhas`);

    return {
      processed: orphanLeads.length,
      success: successCount,
      failed: failedCount,
    };
  } catch (error) {
    logger.error('[OrphanLeads] ❌ Erro ao processar leads órfãos:', error);
    return {
      processed: 0,
      success: 0,
      failed: 0,
      error: error.message,
    };
  }
}

/**
 * Agenda cron job (roda a cada 5 minutos)
 */
export function startOrphanLeadsProcessor() {
  // Cron: '*/5 * * * *' = a cada 5 minutos
  cron.schedule('*/5 * * * *', async () => {
    logger.info('[OrphanLeads] ⏰ Iniciando processamento agendado...');
    await processOrphanLeads();
  });

  logger.info('[OrphanLeads] 🚀 Cron job iniciado (executa a cada 5 minutos)');
}

/**
 * Executa processamento manual (para testes)
 */
export async function runOrphanLeadsProcessorNow() {
  logger.info('[OrphanLeads] 🔄 Executando processamento manual...');
  return await processOrphanLeads();
}

export default {
  startOrphanLeadsProcessor,
  runOrphanLeadsProcessorNow,
};
