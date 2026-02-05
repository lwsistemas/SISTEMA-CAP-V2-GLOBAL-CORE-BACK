import { DataTypes, Model } from 'sequelize';

class Notification extends Model {
  static initModel(sequelize) {
    Notification.init(
      {
        id: {
          type: DataTypes.BIGINT,
          primaryKey: true,
          autoIncrement: true,
        },
        user_id: {
          type: DataTypes.BIGINT,
          allowNull: false,
          comment: 'Usuário que receberá a notificação',
        },
        type: {
          type: DataTypes.ENUM(
            'meeting_reminder',
            'followup_reminder',
            'meeting_alert',
            'followup_alert',
            'lead_assignment',
            'status_update',
            'client_activity',
            'general'
          ),
          allowNull: false,
          comment: 'Tipo de notificação',
        },
        priority: {
          type: DataTypes.ENUM('urgent', 'high', 'normal', 'low'),
          allowNull: false,
          defaultValue: 'normal',
          comment: 'Prioridade da notificação',
        },
        title: {
          type: DataTypes.STRING(255),
          allowNull: false,
          comment: 'Título da notificação',
        },
        message: {
          type: DataTypes.TEXT,
          allowNull: false,
          comment: 'Mensagem da notificação',
        },
        target_type: {
          type: DataTypes.STRING(50),
          allowNull: true,
          comment: 'Tipo do alvo (interaction, client, lead, etc)',
        },
        target_id: {
          type: DataTypes.BIGINT,
          allowNull: true,
          comment: 'ID do alvo',
        },
        metadata: {
          type: DataTypes.JSON,
          allowNull: true,
          comment: 'Dados adicionais (icon, color, link, etc)',
        },
        read: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
          comment: 'Se foi lida',
        },
        read_at: {
          type: DataTypes.DATE,
          allowNull: true,
          comment: 'Quando foi lida',
        },
      },
      {
        sequelize,
        modelName: 'Notification',
        tableName: 'notifications',
        timestamps: true,
        underscored: true,
        indexes: [
          { fields: ['user_id'] },
          { fields: ['user_id', 'read'] },
          { fields: ['type'] },
          { fields: ['priority'] },
          { fields: ['target_type', 'target_id'] },
          { fields: ['created_at'] },
        ],
      }
    );

    return Notification;
  }

  static associate(models) {
    // Notificação pertence a um usuário
    this.belongsTo(models.User, {
      foreignKey: 'user_id',
      as: 'user',
    });
  }

  /**
   * Instance Methods
   */

  // Marcar como lida
  async markAsRead() {
    this.read = true;
    this.read_at = new Date();
    await this.save();
    return this;
  }

  // Verificar se está não lida
  isUnread() {
    return !this.read;
  }

  // Verificar se é urgente
  isUrgent() {
    return this.priority === 'urgent';
  }

  // Verificar se expirou (mais de 7 dias)
  isExpired() {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    return new Date(this.created_at) < sevenDaysAgo;
  }

  /**
   * Hooks
   */
  static addHooks() {
    // Antes de criar, validar dados
    this.beforeCreate(async (notification) => {
      if (!notification.title || !notification.message) {
        throw new Error('Title and message are required');
      }
    });
  }

  /**
   * Scopes
   */
  static defineScopes() {
    this.addScope('unread', {
      where: { read: false },
    });

    this.addScope('urgent', {
      where: { priority: 'urgent' },
    });

    this.addScope('recent', {
      where: {
        created_at: {
          [DataTypes.Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        },
      },
    });

    this.addScope('byType', (type) => ({
      where: { type },
    }));
  }
}

export default Notification;
