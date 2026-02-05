import { DataTypes, Model } from 'sequelize';

export default class ClientJourney extends Model {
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
        stage: {
          type: DataTypes.ENUM(
            'lead',
            'prospect',
            'negotiation',
            'customer',
            'retention',
            'churn_prevention',
            'win_back'
          ),
          allowNull: false,
        },
        status: {
          type: DataTypes.ENUM(
            'pending',
            'in_progress',
            'completed',
            'lost',
            'cancelled'
          ),
          defaultValue: 'pending',
        },
        assigned_to: {
          type: DataTypes.BIGINT,
          allowNull: true,
          references: {
            model: 'users',
            key: 'id',
          },
        },
        title: {
          type: DataTypes.STRING(200),
          allowNull: false,
        },
        description: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        notes: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        next_action: {
          type: DataTypes.STRING(100),
          allowNull: true,
        },
        next_action_date: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        started_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        completed_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        due_date: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        priority: {
          type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
          defaultValue: 'medium',
        },
      },
      {
        sequelize,
        tableName: 'client_journey',
        timestamps: true,
        underscored: true,
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
        indexes: [
          { fields: ['client_id'] },
          { fields: ['stage'] },
          { fields: ['status'] },
          { fields: ['assigned_to'] },
          { fields: ['next_action_date'] },
          { fields: ['priority'] },
        ],
      }
    );

    return this;
  }

  static associate(models) {
    this.belongsTo(models.Client, { foreignKey: 'client_id', as: 'client' });
    this.belongsTo(models.User, { foreignKey: 'assigned_to', as: 'assigned_agent' });
  }
}
