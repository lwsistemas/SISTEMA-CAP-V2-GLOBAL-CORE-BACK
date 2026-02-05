import { Op } from 'sequelize';
import { models } from '../database/index.js';
import { NotFoundError } from '../exceptions/ApiError.js';
import { logger } from '../Config/logger.js';

class NotificationRepository {
  /**
   * Criar notificação
   */
  async create(data) {
    try {
      const notification = await models.Notification.create(data);
      logger.debug(`[NotificationRepository] Notification created: ${notification.id}`);
      return notification;
    } catch (error) {
      logger.error('[NotificationRepository] Error creating notification:', error);
      throw error;
    }
  }

  /**
   * Buscar notificação por ID
   */
  async findById(id) {
    const notification = await models.Notification.findByPk(id, {
      include: [{ model: models.User, as: 'user', attributes: ['id', 'full_name', 'email'] }],
    });

    if (!notification) {
      throw new NotFoundError('Notificação não encontrada');
    }

    return notification;
  }

  /**
   * Listar notificações do usuário
   */
  async findByUserId(userId, options = {}) {
    const { limit = 50, offset = 0, unreadOnly = false, type = null } = options;

    const where = { user_id: userId };

    if (unreadOnly) {
      where.read = false;
    }

    if (type) {
      where.type = type;
    }

    const notifications = await models.Notification.findAll({
      where,
      limit,
      offset,
      order: [
        ['priority', 'ASC'], // urgent, high, normal, low
        ['created_at', 'DESC'],
      ],
    });

    return notifications;
  }

  /**
   * Contar notificações não lidas do usuário
   */
  async countUnread(userId) {
    return await models.Notification.count({
      where: {
        user_id: userId,
        read: false,
      },
    });
  }

  /**
   * Marcar como lida
   */
  async markAsRead(id) {
    const notification = await this.findById(id);
    await notification.markAsRead();
    logger.debug(`[NotificationRepository] Notification marked as read: ${id}`);
    return notification;
  }

  /**
   * Marcar todas como lidas
   */
  async markAllAsRead(userId) {
    const [affectedCount] = await models.Notification.update(
      {
        read: true,
        read_at: new Date(),
      },
      {
        where: {
          user_id: userId,
          read: false,
        },
      }
    );

    logger.debug(`[NotificationRepository] Marked ${affectedCount} notifications as read for user ${userId}`);
    return affectedCount;
  }

  /**
   * Deletar notificação
   */
  async delete(id) {
    const notification = await this.findById(id);
    await notification.destroy();
    logger.debug(`[NotificationRepository] Notification deleted: ${id}`);
    return true;
  }

  /**
   * Deletar notificações antigas (mais de 30 dias)
   */
  async deleteOld(days = 30) {
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const affectedCount = await models.Notification.destroy({
      where: {
        created_at: {
          [Op.lt]: cutoffDate,
        },
        read: true,
      },
    });

    logger.info(`[NotificationRepository] Deleted ${affectedCount} old notifications`);
    return affectedCount;
  }

  /**
   * Buscar notificações duplicadas (mesmo tipo/alvo nas últimas 24h)
   */
  async findDuplicates(userId, type, targetType, targetId) {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    return await models.Notification.findAll({
      where: {
        user_id: userId,
        type,
        target_type: targetType,
        target_id: targetId,
        created_at: {
          [Op.gte]: oneDayAgo,
        },
      },
    });
  }

  /**
   * Criar notificações em lote
   */
  async bulkCreate(notificationsData) {
    try {
      const notifications = await models.Notification.bulkCreate(notificationsData);
      logger.debug(`[NotificationRepository] Bulk created ${notifications.length} notifications`);
      return notifications;
    } catch (error) {
      logger.error('[NotificationRepository] Error bulk creating notifications:', error);
      throw error;
    }
  }

  /**
   * Buscar estatísticas de notificações do usuário
   */
  async getStats(userId) {
    const total = await models.Notification.count({
      where: { user_id: userId },
    });

    const unread = await this.countUnread(userId);

    const byType = await models.Notification.findAll({
      where: { user_id: userId, read: false },
      attributes: ['type', [models.Sequelize.fn('COUNT', models.Sequelize.col('id')), 'count']],
      group: ['type'],
      raw: true,
    });

    const byPriority = await models.Notification.findAll({
      where: { user_id: userId, read: false },
      attributes: ['priority', [models.Sequelize.fn('COUNT', models.Sequelize.col('id')), 'count']],
      group: ['priority'],
      raw: true,
    });

    return {
      total,
      unread,
      read: total - unread,
      byType: byType.reduce((acc, item) => {
        acc[item.type] = parseInt(item.count);
        return acc;
      }, {}),
      byPriority: byPriority.reduce((acc, item) => {
        acc[item.priority] = parseInt(item.count);
        return acc;
      }, {}),
    };
  }
}

export default new NotificationRepository();
