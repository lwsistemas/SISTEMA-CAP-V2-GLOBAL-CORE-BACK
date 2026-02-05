import { DataTypes, Model } from 'sequelize';

export default class ClientInteraction extends Model {
  static init(sequelize) {
    super.init(
      {
        id: {
          type: DataTypes.BIGINT,
          autoIncrement: true,
          primaryKey: true,
        },
        client_id: {
          type: DataTypes.BIGINT,
          allowNull: false,
          references: {
            model: 'clients',
            key: 'id',
          },
        },
        user_id: {
          type: DataTypes.BIGINT,
          allowNull: false,
          references: {
            model: 'users',
            key: 'id',
          },
          comment: 'Usuário que registrou a interação',
        },
        type: {
          type: DataTypes.ENUM(
            'call',
            'email',
            'whatsapp',
            'meeting',
            'sms',
            'chat',
            'video_call',
            'note',
            'other',
            'status_change',
            'system'
          ),
          allowNull: false,
          comment: 'Tipo de interação',
        },
        direction: {
          type: DataTypes.ENUM('inbound', 'outbound'),
          allowNull: true,
          comment: 'Direção da interação (entrada/saída) - aplicável para call, email, whatsapp',
        },
        subject: {
          type: DataTypes.STRING(255),
          allowNull: true,
        },
        description: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        outcome: {
          type: DataTypes.ENUM(
            'positive',
            'negative',
            'neutral',
            'no_answer',
            'scheduled',
            'successful',
            'busy',
            'interested',
            'not_interested',
            'callback_requested',
            'rejected',
            'voicemail',
            'other',
            'completed',
            'cancelled'
          ),
          allowNull: true,
          comment: 'Resultado da interação',
        },
        sentiment: {
          type: DataTypes.ENUM('positive', 'neutral', 'negative'),
          allowNull: true,
        },
        duration_minutes: {
          type: DataTypes.INTEGER,
          allowNull: true,
        },
        scheduled_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        completed_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        next_followup_at: {
          type: DataTypes.DATE,
          allowNull: true,
          comment: 'Próximo follow-up agendado',
        },
        recording_url: {
          type: DataTypes.STRING(500),
          allowNull: true,
        },
        attachments: {
          type: DataTypes.JSON,
          allowNull: true,
        },
        metadata: {
          type: DataTypes.JSON,
          allowNull: true,
        },
        old_status: {
          type: DataTypes.STRING(50),
          allowNull: true,
          comment: 'Status anterior (para status_change)',
        },
        new_status: {
          type: DataTypes.STRING(50),
          allowNull: true,
          comment: 'Novo status (para status_change)',
        },
        is_private: {
          type: DataTypes.BOOLEAN,
          defaultValue: false,
          comment: 'Nota privada apenas para o agente',
        },
        call_started_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        call_ended_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
      },
      {
        sequelize,
        tableName: 'client_interactions',
        timestamps: true,
        underscored: true,
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
        indexes: [
          { fields: ['client_id'] },
          { fields: ['user_id'] },
          { fields: ['type'] },
          { fields: ['scheduled_at'] },
          { fields: ['next_followup_at'] },
          { fields: ['completed_at'] },
          { fields: ['outcome'] },
        ],
      }
    );

    return this;
  }

  static associate(models) {
    this.belongsTo(models.Client, { foreignKey: 'client_id', as: 'client' });
    this.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
  }
}
