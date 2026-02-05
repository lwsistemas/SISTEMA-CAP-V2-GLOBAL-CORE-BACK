import { DataTypes, Model } from 'sequelize';

export default class Team extends Model {
  static init(sequelize) {
    super.init(
      {
        id: {
          type: DataTypes.BIGINT,
          autoIncrement: true,
          primaryKey: true,
        },
        name: {
          type: DataTypes.STRING(100),
          allowNull: false,
        },
        description: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        manager_id: {
          type: DataTypes.BIGINT,
          allowNull: true,
          references: {
            model: 'users',
            key: 'id',
          },
        },
        status: {
          type: DataTypes.ENUM('active', 'inactive'),
          defaultValue: 'active',
        },
        target_monthly: {
          type: DataTypes.DECIMAL(15, 2),
          allowNull: true,
          comment: 'Meta mensal do time',
        },
        metadata: {
          type: DataTypes.JSON,
          defaultValue: {},
          comment: 'Dados adicionais (horários, KPIs, etc)',
        },
      },
      {
        sequelize,
        tableName: 'teams',
        timestamps: true,
        underscored: true,
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
      }
    );

    return this;
  }

  static associate(models) {
    // Time tem um gerente (usuário)
    this.belongsTo(models.User, {
      foreignKey: 'manager_id',
      as: 'manager',
    });

    // Time tem muitos agentes
    this.hasMany(models.AgentProfile, {
      foreignKey: 'team_id',
      as: 'agents',
    });
  }
}
