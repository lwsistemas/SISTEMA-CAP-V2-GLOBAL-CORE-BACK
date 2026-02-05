import { DataTypes, Model } from 'sequelize';

export default class UserAuth extends Model {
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
        password_hash: {
          type: DataTypes.STRING(255),
          allowNull: false,
        },
        refresh_token: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        last_login: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        login_attempts: {
          type: DataTypes.INTEGER,
          defaultValue: 0,
        },
        blocked_until: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        password_reset_token: {
          type: DataTypes.STRING(255),
          allowNull: true,
        },
        password_reset_expires: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        first_access_token: {
          type: DataTypes.STRING(6),
          allowNull: true,
        },
        first_access_token_expires: {
          type: DataTypes.DATE,
          allowNull: true,
        },
      },
      {
        sequelize,
        tableName: 'user_auth',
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
  }
}
