import express from 'express';
import NotificationController from '../Controller/NotificationController.js';
import { authMiddleware } from '../Middleware/auth.middleware.js';

const router = express.Router();

// Todas as rotas requerem autenticação
router.use(authMiddleware);

/**
 * @swagger
 * /api/v1/notifications:
 *   get:
 *     summary: Listar notificações do usuário
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Limite de resultados
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Offset para paginação
 *       - in: query
 *         name: unread_only
 *         schema:
 *           type: boolean
 *         description: Filtrar apenas não lidas
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [meeting_reminder, followup_reminder, meeting_alert, followup_alert, lead_assignment, status_update, client_activity, general]
 *         description: Filtrar por tipo
 *     responses:
 *       200:
 *         description: Lista de notificações
 */
router.get('/notifications', NotificationController.listNotifications);

/**
 * @swagger
 * /api/v1/notifications/unread-count:
 *   get:
 *     summary: Contar notificações não lidas
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Contador de notificações não lidas
 */
router.get('/notifications/unread-count', NotificationController.getUnreadCount);

/**
 * @swagger
 * /api/v1/notifications/stats:
 *   get:
 *     summary: Estatísticas de notificações
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Estatísticas (total, não lidas, por tipo, por prioridade)
 */
router.get('/notifications/stats', NotificationController.getStats);

/**
 * @swagger
 * /api/v1/notifications/mark-all-read:
 *   post:
 *     summary: Marcar todas notificações como lidas
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Notificações marcadas como lidas
 */
router.post('/notifications/mark-all-read', NotificationController.markAllAsRead);

/**
 * @swagger
 * /api/v1/notifications/{id}/read:
 *   patch:
 *     summary: Marcar notificação como lida
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID da notificação
 *     responses:
 *       200:
 *         description: Notificação marcada como lida
 *       403:
 *         description: Sem permissão
 *       404:
 *         description: Notificação não encontrada
 */
router.patch('/notifications/:id/read', NotificationController.markAsRead);

/**
 * @swagger
 * /api/v1/notifications/{id}:
 *   delete:
 *     summary: Deletar notificação
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID da notificação
 *     responses:
 *       200:
 *         description: Notificação deletada
 *       403:
 *         description: Sem permissão
 *       404:
 *         description: Notificação não encontrada
 */
router.delete('/notifications/:id', NotificationController.deleteNotification);

export default router;
