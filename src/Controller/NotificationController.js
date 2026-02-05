import NotificationService from '../Service/NotificationService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

class NotificationController {
  /**
   * GET /api/v1/notifications
   * Listar notificações do usuário
   */
  listNotifications = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const { limit = 50, offset = 0, unread_only = false, type = null } = req.query;

    const options = {
      limit: parseInt(limit),
      offset: parseInt(offset),
      unreadOnly: unread_only === 'true',
      type,
    };

    const notifications = await NotificationService.getUserNotifications(userId, options);

    res.status(200).json({
      success: true,
      data: notifications,
      pagination: {
        limit: options.limit,
        offset: options.offset,
        total: notifications.length,
      },
    });
  });

  /**
   * GET /api/v1/notifications/unread-count
   * Contar notificações não lidas
   */
  getUnreadCount = asyncHandler(async (req, res) => {
    const userId = req.user.id;

    const count = await NotificationService.getUnreadCount(userId);

    res.status(200).json({
      success: true,
      data: {
        count,
      },
    });
  });

  /**
   * GET /api/v1/notifications/stats
   * Estatísticas de notificações
   */
  getStats = asyncHandler(async (req, res) => {
    const userId = req.user.id;

    const stats = await NotificationService.getStats(userId);

    res.status(200).json({
      success: true,
      data: stats,
    });
  });

  /**
   * PATCH /api/v1/notifications/:id/read
   * Marcar notificação como lida
   */
  markAsRead = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const userId = req.user.id;

    const notification = await NotificationService.markAsRead(parseInt(id), userId);

    res.status(200).json({
      success: true,
      message: 'Notificação marcada como lida',
      data: notification,
    });
  });

  /**
   * POST /api/v1/notifications/mark-all-read
   * Marcar todas como lidas
   */
  markAllAsRead = asyncHandler(async (req, res) => {
    const userId = req.user.id;

    const count = await NotificationService.markAllAsRead(userId);

    res.status(200).json({
      success: true,
      message: `${count} notificações marcadas como lidas`,
      data: {
        count,
      },
    });
  });

  /**
   * DELETE /api/v1/notifications/:id
   * Deletar notificação
   */
  deleteNotification = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const userId = req.user.id;

    await NotificationService.deleteNotification(parseInt(id), userId);

    res.status(200).json({
      success: true,
      message: 'Notificação deletada com sucesso',
    });
  });
}

export default new NotificationController();
