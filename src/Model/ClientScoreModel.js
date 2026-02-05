import { DataTypes, Model } from 'sequelize';

export default class ClientScore extends Model {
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
          unique: true,
          references: {
            model: 'clients',
            key: 'id',
          },
        },
        nps_score: {
          type: DataTypes.INTEGER,
          allowNull: true,
          validate: {
            min: 0,
            max: 10,
          },
        },
        nps_category: {
          type: DataTypes.ENUM('detractor', 'passive', 'promoter'),
          allowNull: true,
        },
        engagement_score: {
          type: DataTypes.DECIMAL(5, 2),
          allowNull: true,
          validate: {
            min: 0,
            max: 100,
          },
        },
        health_score: {
          type: DataTypes.DECIMAL(5, 2),
          allowNull: true,
          validate: {
            min: 0,
            max: 100,
          },
        },
        churn_risk_score: {
          type: DataTypes.DECIMAL(3, 2),
          allowNull: true,
          validate: {
            min: 0,
            max: 1,
          },
        },
        churn_risk_level: {
          type: DataTypes.ENUM('low', 'medium', 'high', 'critical'),
          allowNull: true,
        },
        upsell_score: {
          type: DataTypes.DECIMAL(5, 2),
          allowNull: true,
          validate: {
            min: 0,
            max: 100,
          },
        },
        satisfaction_score: {
          type: DataTypes.DECIMAL(5, 2),
          allowNull: true,
          validate: {
            min: 0,
            max: 100,
          },
        },
        response_rate: {
          type: DataTypes.DECIMAL(5, 2),
          allowNull: true,
          validate: {
            min: 0,
            max: 100,
          },
        },
        feature_adoption_score: {
          type: DataTypes.DECIMAL(5, 2),
          allowNull: true,
          validate: {
            min: 0,
            max: 100,
          },
        },
        days_since_last_interaction: {
          type: DataTypes.INTEGER,
          allowNull: true,
        },
        total_interactions: {
          type: DataTypes.INTEGER,
          defaultValue: 0,
        },
        successful_interactions: {
          type: DataTypes.INTEGER,
          defaultValue: 0,
        },
        contract_compliance: {
          type: DataTypes.DECIMAL(5, 2),
          allowNull: true,
          validate: {
            min: 0,
            max: 100,
          },
        },
        payment_punctuality: {
          type: DataTypes.DECIMAL(5, 2),
          allowNull: true,
          validate: {
            min: 0,
            max: 100,
          },
        },
        last_calculated_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        metadata: {
          type: DataTypes.JSON,
          allowNull: true,
        },
      },
      {
        sequelize,
        tableName: 'client_scores',
        timestamps: true,
        underscored: true,
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
        indexes: [
          { fields: ['client_id'], unique: true },
          { fields: ['nps_score'] },
          { fields: ['churn_risk_score'] },
          { fields: ['churn_risk_level'] },
          { fields: ['health_score'] },
          { fields: ['engagement_score'] },
        ],
      }
    );

    return this;
  }

  static associate(models) {
    this.belongsTo(models.Client, { foreignKey: 'client_id', as: 'client' });
  }
}
