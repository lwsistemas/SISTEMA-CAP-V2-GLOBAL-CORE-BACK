import { logger } from '../Config/logger.js';

/**
 * NotificationEngine - Lógica pura para processamento de notificações
 *
 * Responsabilidades:
 * - Determinar tipo de notificação baseado em eventos
 * - Calcular prioridade de notificações
 * - Validar regras de envio
 * - Formatar mensagens de notificação
 *
 * SEM dependências de Repository/Service (arquitetura limpa)
 */
class NotificationEngine {
  /**
   * Determinar tipo de notificação baseado em evento
   */
  static getNotificationType(event) {
    const typeMap = {
      'meeting_scheduled': 'meeting_reminder',
      'followup_scheduled': 'followup_reminder',
      'meeting_starting': 'meeting_alert',
      'followup_due': 'followup_alert',
      'lead_assigned': 'lead_assignment',
      'status_changed': 'status_update',
      'client_response': 'client_activity',
    };

    return typeMap[event] || 'general';
  }

  /**
   * Calcular prioridade da notificação
   */
  static calculatePriority(data) {
    // Urgente: reunião/follow-up em menos de 15 minutos
    if (data.minutesUntil !== undefined && data.minutesUntil <= 15) {
      return 'urgent';
    }

    // Alta: reunião/follow-up em menos de 1 hora
    if (data.minutesUntil !== undefined && data.minutesUntil <= 60) {
      return 'high';
    }

    // Normal: reunião/follow-up em menos de 24 horas
    if (data.minutesUntil !== undefined && data.minutesUntil <= 1440) {
      return 'normal';
    }

    // Baixa: tudo o resto
    return 'low';
  }

  /**
   * Validar se deve enviar notificação
   */
  static shouldSendNotification(notification, existingNotifications = []) {
    // Não enviar duplicadas (mesmo tipo + mesmo alvo + últimas 24h)
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const isDuplicate = existingNotifications.some(existing =>
      existing.type === notification.type &&
      existing.target_id === notification.target_id &&
      existing.target_type === notification.target_type &&
      new Date(existing.created_at) > oneDayAgo
    );

    if (isDuplicate) {
      logger.debug(`[NotificationEngine] Duplicate notification blocked: ${notification.type}`);
      return false;
    }

    return true;
  }

  /**
   * Formatar mensagem de notificação
   */
  static formatMessage(type, data) {
    const templates = {
      meeting_reminder: {
        title: '🤝 Reunião agendada',
        message: (d) => `Você tem uma reunião "${d.subject}" com ${d.clientName} em ${d.timeUntil}`,
      },
      followup_reminder: {
        title: '⏰ Follow-up agendado',
        message: (d) => `Follow-up com ${d.clientName}: "${d.subject}" em ${d.timeUntil}`,
      },
      meeting_alert: {
        title: '🔔 Reunião começando!',
        message: (d) => `Sua reunião com ${d.clientName} está começando agora!`,
      },
      followup_alert: {
        title: '⚠️ Follow-up pendente',
        message: (d) => `Follow-up com ${d.clientName} está atrasado`,
      },
      lead_assignment: {
        title: '🎯 Novo lead atribuído',
        message: (d) => `Novo lead: ${d.clientName} - ${d.source}`,
      },
      status_update: {
        title: '🔄 Status alterado',
        message: (d) => `${d.clientName}: ${d.oldStatus} → ${d.newStatus}`,
      },
      client_activity: {
        title: '💬 Atividade do cliente',
        message: (d) => `${d.clientName} ${d.activity}`,
      },
    };

    const template = templates[type] || {
      title: '📢 Notificação',
      message: (d) => d.message || 'Nova notificação',
    };

    return {
      title: template.title,
      message: template.message(data),
    };
  }

  /**
   * Calcular tempo até o evento (formato amigável)
   */
  static formatTimeUntil(minutes) {
    if (minutes < 1) return 'agora';
    if (minutes < 60) return `${minutes} minuto${minutes > 1 ? 's' : ''}`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hora${hours > 1 ? 's' : ''}`;

    const days = Math.floor(hours / 24);
    return `${days} dia${days > 1 ? 's' : ''}`;
  }

  /**
   * Determinar ícone da notificação
   */
  static getNotificationIcon(type) {
    const icons = {
      meeting_reminder: '🤝',
      followup_reminder: '⏰',
      meeting_alert: '🔔',
      followup_alert: '⚠️',
      lead_assignment: '🎯',
      status_update: '🔄',
      client_activity: '💬',
    };

    return icons[type] || '📢';
  }

  /**
   * Determinar cor da notificação (para UI)
   */
  static getNotificationColor(priority) {
    const colors = {
      urgent: 'red',
      high: 'orange',
      normal: 'blue',
      low: 'gray',
    };

    return colors[priority] || 'gray';
  }

  /**
   * Validar dados de notificação
   */
  static validateNotificationData(data) {
    const required = ['user_id', 'type'];
    const missing = required.filter(field => !data[field]);

    if (missing.length > 0) {
      throw new Error(`Missing required fields: ${missing.join(', ')}`);
    }

    return true;
  }

  /**
   * Criar payload completo de notificação
   */
  static buildNotificationPayload(event, data) {
    this.validateNotificationData({ user_id: data.userId, type: event });

    const type = this.getNotificationType(event);
    const priority = this.calculatePriority(data);
    const { title, message } = this.formatMessage(type, data);
    const icon = this.getNotificationIcon(type);
    const color = this.getNotificationColor(priority);

    return {
      user_id: data.userId,
      type,
      priority,
      title,
      message,
      target_type: data.targetType || null,
      target_id: data.targetId || null,
      metadata: {
        icon,
        color,
        event,
        ...data.metadata,
      },
      read: false,
      read_at: null,
    };
  }

  /**
   * Processar notificações em lote
   */
  static batchNotifications(notifications) {
    // Agrupar por usuário
    const byUser = notifications.reduce((acc, notif) => {
      const userId = notif.user_id;
      if (!acc[userId]) acc[userId] = [];
      acc[userId].push(notif);
      return acc;
    }, {});

    // Ordenar por prioridade
    const priorityOrder = { urgent: 1, high: 2, normal: 3, low: 4 };

    Object.keys(byUser).forEach(userId => {
      byUser[userId].sort((a, b) => {
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      });
    });

    return byUser;
  }
}

export default NotificationEngine;
