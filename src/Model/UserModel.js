import { DataTypes, Model } from 'sequelize';

export default class User extends Model {
  static init(sequelize) {
    super.init(
      {
        id: {
          type: DataTypes.BIGINT,
          autoIncrement: true,
          primaryKey: true,
        },
        full_name: {
          type: DataTypes.STRING(150),
          allowNull: false,
        },
        social_name: {
          type: DataTypes.STRING(150),
          allowNull: true,
        },
        gender: {
          type: DataTypes.STRING(20),
          allowNull: true,
        },
        birth_date: {
          type: DataTypes.DATEONLY,
          allowNull: true,
        },
        cpf: {
          type: DataTypes.STRING(14),
          allowNull: false,
          unique: true,
        },
        rg: {
          type: DataTypes.STRING(30),
          allowNull: true,
        },
        rg_issuer: {
          type: DataTypes.STRING(30),
          allowNull: true,
        },
        rg_state: {
          type: DataTypes.STRING(2),
          allowNull: true,
        },
        mother_name: {
          type: DataTypes.STRING(150),
          allowNull: true,
        },
        father_name: {
          type: DataTypes.STRING(150),
          allowNull: true,
        },
        email: {
          type: DataTypes.STRING(150),
          allowNull: false,
          unique: true,
          validate: {
            isEmail: true,
          },
        },
        phone: {
          type: DataTypes.STRING(50),
          allowNull: true,
        },
        emergency_contact: {
          type: DataTypes.STRING(150),
          allowNull: true,
        },
        emergency_phone: {
          type: DataTypes.STRING(50),
          allowNull: true,
        },
        address_street: {
          type: DataTypes.STRING(150),
          allowNull: true,
        },
        address_number: {
          type: DataTypes.STRING(20),
          allowNull: true,
        },
        address_complement: {
          type: DataTypes.STRING(100),
          allowNull: true,
        },
        address_neighborhood: {
          type: DataTypes.STRING(100),
          allowNull: true,
        },
        address_city: {
          type: DataTypes.STRING(100),
          allowNull: true,
        },
        address_state: {
          type: DataTypes.STRING(2),
          allowNull: true,
        },
        address_zipcode: {
          type: DataTypes.STRING(20),
          allowNull: true,
        },
        address_country: {
          type: DataTypes.STRING(50),
          allowNull: true,
        },
        status: {
          type: DataTypes.STRING(30),
          defaultValue: 'active',
        },
        hired_at: {
          type: DataTypes.DATEONLY,
          allowNull: true,
        },
        terminated_at: {
          type: DataTypes.DATEONLY,
          allowNull: true,
        },
        termination_reason: {
          type: DataTypes.STRING(255),
          allowNull: true,
        },
        first_login: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: true,
        },
      },
      {
        sequelize,
        tableName: 'users',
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
    this.hasOne(models.UserAuth, { foreignKey: 'user_id', as: 'auth' });
    this.hasOne(models.AgentProfile, { foreignKey: 'user_id', as: 'agent_profile' });
    this.hasMany(models.Team, { foreignKey: 'manager_id', as: 'managedTeams' });
    this.belongsToMany(models.Role, {
      through: models.UserRole,
      foreignKey: 'user_id',
      as: 'roles',
    });
  }
}
