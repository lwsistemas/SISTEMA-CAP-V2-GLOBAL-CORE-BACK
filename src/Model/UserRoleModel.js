import { DataTypes, Model } from 'sequelize';

export default class UserRole extends Model {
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
        },
        role_id: {
          type: DataTypes.BIGINT,
          allowNull: false,
        },
        granted_at: {
          type: DataTypes.DATE,
          defaultValue: DataTypes.NOW,
        },
        granted_by: {
          type: DataTypes.BIGINT,
          allowNull: true,
        },
      },
      {
        sequelize,
        tableName: 'user_roles',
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
    this.belongsTo(models.User, { foreignKey: 'granted_by', as: 'granter' });
  }
}
