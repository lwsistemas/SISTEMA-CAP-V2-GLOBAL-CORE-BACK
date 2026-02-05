import { DataTypes, Model } from 'sequelize';

export default class AgentProfile extends Model {
  static init(sequelize) {
    super.init(
      {
        id: {
          type: DataTypes.BIGINT,
          autoIncrement: true,
          primaryKey: true,
        },
        user_id: {
          type: DataTypes.BIGINT,
          allowNull: false,
          unique: true,
        },
        agent_code: {
          type: DataTypes.STRING(20),
          allowNull: false,
          unique: true,
        },
        department: {
          type: DataTypes.STRING(100),
          allowNull: true,
        },
        position: {
          type: DataTypes.STRING(100),
          allowNull: true,
        },
        supervisor_id: {
          type: DataTypes.BIGINT,
          allowNull: true,
        },
        hire_date: {
          type: DataTypes.DATEONLY,
          allowNull: true,
        },
        status: {
          type: DataTypes.STRING(30),
          defaultValue: 'active',
        },
        work_schedule: {
          type: DataTypes.STRING(50),
          allowNull: true,
        },
        salary: {
          type: DataTypes.DECIMAL(10, 2),
          allowNull: true,
        },
        commission_rate: {
          type: DataTypes.DECIMAL(5, 2),
          allowNull: true,
        },
        metadata: {
          type: DataTypes.JSON,
          defaultValue: {},
        },
        team_id: {
          type: DataTypes.BIGINT,
          allowNull: true,
          references: {
            model: 'teams',
            key: 'id',
          },
        },
      },
      {
        sequelize,
        tableName: 'agent_profiles',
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
    this.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
    this.belongsTo(models.User, { foreignKey: 'supervisor_id', as: 'supervisor' });
    this.belongsTo(models.Team, { foreignKey: 'team_id', as: 'team' });
  }
}
