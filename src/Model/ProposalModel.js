import { DataTypes, Model } from 'sequelize';

export default class Proposal extends Model {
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
        agent_id: {
          type: DataTypes.BIGINT,
          allowNull: true,
          references: {
            model: 'users',
            key: 'id',
          },
        },
        proposal_code: {
          type: DataTypes.STRING(50),
          allowNull: false,
          unique: true,
        },
        title: {
          type: DataTypes.STRING(255),
          allowNull: false,
        },
        description: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        items: {
          type: DataTypes.JSON,
          allowNull: true,
        },
        total_value: {
          type: DataTypes.DECIMAL(15, 2),
          allowNull: false,
          defaultValue: 0.0,
        },
        discount: {
          type: DataTypes.DECIMAL(15, 2),
          defaultValue: 0.0,
        },
        final_value: {
          type: DataTypes.DECIMAL(15, 2),
          allowNull: false,
        },
        currency: {
          type: DataTypes.STRING(3),
          defaultValue: 'BRL',
        },
        status: {
          type: DataTypes.ENUM(
            'draft',
            'sent',
            'viewed',
            'under_review',
            'accepted',
            'rejected',
            'expired',
            'cancelled'
          ),
          defaultValue: 'draft',
        },
        valid_until: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        sent_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        viewed_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        accepted_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        rejected_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        rejection_reason: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        notes: {
          type: DataTypes.TEXT,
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
      },
      {
        sequelize,
        tableName: 'proposals',
        timestamps: true,
        underscored: true,
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
        indexes: [
          { fields: ['client_id'] },
          { fields: ['agent_id'] },
          { fields: ['proposal_code'], unique: true },
          { fields: ['status'] },
          { fields: ['valid_until'] },
        ],
      }
    );

    return this;
  }

  static associate(models) {
    this.belongsTo(models.Client, { foreignKey: 'client_id', as: 'client' });
    this.belongsTo(models.User, { foreignKey: 'agent_id', as: 'agent' });
    this.hasMany(models.Contract, { foreignKey: 'proposal_id', as: 'contracts' });
  }
}
