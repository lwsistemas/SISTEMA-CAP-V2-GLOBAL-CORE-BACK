import cron from 'node-cron';
import { Op } from 'sequelize';
import { models } from '../database/index.js';
import NotificationService from '../Service/NotificationService.js';
import { logger } from '../Config/logger.js';

/**
 * Cron Job: Verificar agendamentos próximos e criar notificações
 *
 * Executa a cada 5 minutos
 * Notifica sobre:
 * - Reuniões em 15 minutos, 1 hora, 24 horas
 * - Follow-ups em 15 minutos, 1 hora, 24 horas
 */

let cronJob = null;

async function checkUpcomingInteractions() {
  try {
    logger.debug('[UpcomingInteractionsNotifier] Checking upcoming interactions...');

    const now = new Date();

    // Intervalos para notificações
    const intervals = [
      { minutes: 15, label: '15min' },
      { minutes: 60, label: '1h' },
      { minutes: 1440, label: '24h' }, // 24 horas
    ];

    for (const interval of intervals) {
      const windowStart = new Date(now.getTime() + interval.minutes * 60 * 1000);
      const windowEnd = new Date(windowStart.getTime() + 5 * 60 * 1000); // Janela de 5 minutos

      // Buscar interações agendadas neste intervalo
      const upcomingInteractions = await models.Interaction.findAll({
        where: {
          outcome: 'scheduled',
          scheduled_at: {
            [Op.gte]: windowStart,
            [Op.lt]: windowEnd,
          },
        },
        include: [
          {
            model: models.Client,
            as: 'client',
            attributes: ['id', 'full_name', 'email'],
          },
        ],
      });

      logger.debug(
        `[UpcomingInteractionsNotifier] Found ${upcomingInteractions.length} interactions for ${interval.label} window`
      );

      // Criar notificações
      for (const interaction of upcomingInteractions) {
        try {
          // Verificar se já existe notificação para este agendamento neste intervalo
          const existingNotifications = await models.Notification.findAll({
            where: {
              user_id: interaction.user_id,
              target_type: 'interaction',
              target_id: interaction.id,
              created_at: {
                [Op.gte]: new Date(now.getTime() - 30 * 60 * 1000), // últimas 30 min
              },
            },
          });

          // Se já notificou recentemente, pular
          if (existingNotifications.length > 0) {
            logger.debug(
              `[UpcomingInteractionsNotifier] Skipping notification for interaction ${interaction.id} (already notified)`
            );
            continue;
          }

          // Criar notificação baseada no tipo
          if (interaction.type === 'meeting') {
            await NotificationService.notifyUpcomingMeeting(interaction, interval.minutes);
            logger.info(
              `[UpcomingInteractionsNotifier] Meeting notification created for interaction ${interaction.id} (${interval.label})`
            );
          } else if (
            interaction.type === 'note' &&
            interaction.metadata?.interaction_subtype === 'follow_up'
          ) {
            await NotificationService.notifyPendingFollowup(interaction, interval.minutes);
            logger.info(
              `[UpcomingInteractionsNotifier] Follow-up notification created for interaction ${interaction.id} (${interval.label})`
            );
          }
        } catch (error) {
          logger.error(
            `[UpcomingInteractionsNotifier] Error creating notification for interaction ${interaction.id}:`,
            error
          );
        }
      }
    }

    logger.debug('[UpcomingInteractionsNotifier] Check completed');
  } catch (error) {
    logger.error('[UpcomingInteractionsNotifier] Error checking upcoming interactions:', error);
  }
}

/**
 * Verificar agendamentos atrasados (follow-ups que já passaram)
 */
async function checkOverdueFollowups() {
  try {
    logger.debug('[UpcomingInteractionsNotifier] Checking overdue follow-ups...');

    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // Buscar follow-ups atrasados
    const overdueFollowups = await models.Interaction.findAll({
      where: {
        outcome: 'scheduled',
        type: 'note',
        scheduled_at: {
          [Op.lt]: now,
          [Op.gte]: oneDayAgo, // Não mais de 24h atrasado
        },
      },
      include: [
        {
          model: models.Client,
          as: 'client',
          attributes: ['id', 'full_name', 'email'],
        },
      ],
    });

    logger.debug(`[UpcomingInteractionsNotifier] Found ${overdueFollowups.length} overdue follow-ups`);

    for (const followup of overdueFollowups) {
      try {
        // Verificar se já notificou
        const existingNotifications = await models.Notification.findAll({
          where: {
            user_id: followup.user_id,
            type: 'followup_alert',
            target_type: 'interaction',
            target_id: followup.id,
            created_at: {
              [Op.gte]: new Date(now.getTime() - 12 * 60 * 60 * 1000), // últimas 12h
            },
          },
        });

        if (existingNotifications.length === 0) {
          await NotificationService.createNotification('followup_due', {
            userId: followup.user_id,
            clientName: followup.client?.full_name || 'Cliente',
            subject: followup.subject,
            targetType: 'interaction',
            targetId: followup.id,
            metadata: {
              interaction_id: followup.id,
              client_id: followup.client_id,
              scheduled_at: followup.scheduled_at,
            },
          });

          logger.info(
            `[UpcomingInteractionsNotifier] Overdue follow-up notification created for interaction ${followup.id}`
          );
        }
      } catch (error) {
        logger.error(
          `[UpcomingInteractionsNotifier] Error creating overdue notification for interaction ${followup.id}:`,
          error
        );
      }
    }
  } catch (error) {
    logger.error('[UpcomingInteractionsNotifier] Error checking overdue follow-ups:', error);
  }
}

/**
 * Iniciar cron job
 */
export function startUpcomingInteractionsNotifier() {
  if (cronJob) {
    logger.warn('[UpcomingInteractionsNotifier] Cron job already running');
    return;
  }

  // Executar a cada 5 minutos
  cronJob = cron.schedule('*/5 * * * *', async () => {
    await checkUpcomingInteractions();
    await checkOverdueFollowups();
  });

  logger.info('✅ [UpcomingInteractionsNotifier] Cron job started (every 5 minutes)');

  // Executar imediatamente na primeira vez
  setTimeout(() => {
    checkUpcomingInteractions();
    checkOverdueFollowups();
  }, 5000); // Aguarda 5 segundos após o boot
}

/**
 * Parar cron job
 */
export function stopUpcomingInteractionsNotifier() {
  if (cronJob) {
    cronJob.stop();
    cronJob = null;
    logger.info('[UpcomingInteractionsNotifier] Cron job stopped');
  }
}
