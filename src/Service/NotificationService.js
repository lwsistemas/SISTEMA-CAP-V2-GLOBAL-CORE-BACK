import NotificationRepository from '../Repositories/NotificationRepository.js';
import NotificationEngine from '../Engine/NotificationEngine.js';
import { logger } from '../Config/logger.js';
import { NotFoundError, ForbiddenError } from '../exceptions/ApiError.js';

class NotificationService {
  /**
   * Criar notificação
   */
  async createNotification(event, data) {
    // Usar Engine para construir payload
    const payload = NotificationEngine.buildNotificationPayload(event, data);

    // Verificar duplicatas
    const duplicates = await NotificationRepository.findDuplicates(
      payload.user_id,
      payload.type,
      payload.target_type,
      payload.target_id
    );

    if (!NotificationEngine.shouldSendNotification(payload, duplicates)) {
      logger.debug(`[NotificationService] Notification blocked (duplicate): ${event}`);
      return null;
    }

    // Criar notificação
    const notification = await NotificationRepository.create(payload);

    logger.info(`[NotificationService] Notification created: ${notification.id} for user ${payload.user_id}`);

    return notification;
  }

  /**
   * Criar notificações em lote
   */
  async createBulkNotifications(notifications) {
    const payloads = notifications.map((notif) =>
      NotificationEngine.buildNotificationPayload(notif.event, notif.data)
    );

    // Agrupar e ordenar por prioridade
    const grouped = NotificationEngine.batchNotifications(payloads);

    const created = [];
    for (const userId in grouped) {
      const userNotifications = grouped[userId];
      const results = await NotificationRepository.bulkCreate(userNotifications);
      created.push(...results);
    }

    logger.info(`[NotificationService] Bulk created ${created.length} notifications`);

    return created;
  }

  /**
   * Listar notificações do usuário
   */
  async getUserNotifications(userId, options = {}) {
    return await NotificationRepository.findByUserId(userId, options);
  }

  /**
   * Contar não lidas
   */
  async getUnreadCount(userId) {
    return await NotificationRepository.countUnread(userId);
  }

  /**
   * Marcar como lida
   */
  async markAsRead(notificationId, userId) {
    const notification = await NotificationRepository.findById(notificationId);

    // Verificar permissão
    if (notification.user_id !== userId) {
      throw new ForbiddenError('Você não tem permissão para marcar esta notificação');
    }

    await NotificationRepository.markAsRead(notificationId);

    logger.info(`[NotificationService] Notification ${notificationId} marked as read by user ${userId}`);

    return notification;
  }

  /**
   * Marcar todas como lidas
   */
  async markAllAsRead(userId) {
    const count = await NotificationRepository.markAllAsRead(userId);

    logger.info(`[NotificationService] ${count} notifications marked as read for user ${userId}`);

    return count;
  }

  /**
   * Deletar notificação
   */
  async deleteNotification(notificationId, userId) {
    const notification = await NotificationRepository.findById(notificationId);

    // Verificar permissão
    if (notification.user_id !== userId) {
      throw new ForbiddenError('Você não tem permissão para deletar esta notificação');
    }

    await NotificationRepository.delete(notificationId);

    logger.info(`[NotificationService] Notification ${notificationId} deleted by user ${userId}`);

    return true;
  }

  /**
   * Obter estatísticas
   */
  async getStats(userId) {
    return await NotificationRepository.getStats(userId);
  }

  /**
   * Criar notificação de reunião próxima
   */
  async notifyUpcomingMeeting(interaction, minutesUntil) {
    const timeUntil = NotificationEngine.formatTimeUntil(minutesUntil);

    return await this.createNotification('meeting_starting', {
      userId: interaction.user_id,
      clientName: interaction.client?.full_name || 'Cliente',
      subject: interaction.subject,
      timeUntil,
      minutesUntil,
      targetType: 'interaction',
      targetId: interaction.id,
      metadata: {
        interaction_id: interaction.id,
        client_id: interaction.client_id,
        scheduled_at: interaction.scheduled_at,
      },
    });
  }

  /**
   * Criar notificação de follow-up pendente
   */
  async notifyPendingFollowup(interaction, minutesUntil) {
    const timeUntil = NotificationEngine.formatTimeUntil(minutesUntil);

    return await this.createNotification('followup_scheduled', {
      userId: interaction.user_id,
      clientName: interaction.client?.full_name || 'Cliente',
      subject: interaction.subject,
      timeUntil,
      minutesUntil,
      targetType: 'interaction',
      targetId: interaction.id,
      metadata: {
        interaction_id: interaction.id,
        client_id: interaction.client_id,
        scheduled_at: interaction.scheduled_at,
        priority: interaction.metadata?.priority || 'normal',
      },
    });
  }

  /**
   * Criar notificação de lead atribuído
   */
  async notifyLeadAssignment(client, agentId) {
    return await this.createNotification('lead_assigned', {
      userId: agentId,
      clientName: client.full_name,
      source: client.source || 'desconhecida',
      targetType: 'client',
      targetId: client.id,
      metadata: {
        client_id: client.id,
        source: client.source,
        campaign: client.campaign,
      },
    });
  }

  /**
   * Criar notificação de mudança de status
   */
  async notifyStatusChange(client, oldStatus, newStatus, userId) {
    return await this.createNotification('status_changed', {
      userId,
      clientName: client.full_name,
      oldStatus,
      newStatus,
      targetType: 'client',
      targetId: client.id,
      metadata: {
        client_id: client.id,
        old_status: oldStatus,
        new_status: newStatus,
      },
    });
  }

  /**
   * Limpar notificações antigas (executado via cron)
   */
  async cleanupOldNotifications(days = 30) {
    const count = await NotificationRepository.deleteOld(days);

    logger.info(`[NotificationService] Cleanup: deleted ${count} old notifications`);

    return count;
  }
}

export default new NotificationService();
