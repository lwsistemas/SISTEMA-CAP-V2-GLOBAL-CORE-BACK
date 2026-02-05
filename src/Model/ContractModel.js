import { DataTypes, Model } from 'sequelize';

export default class Contract extends Model {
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
        proposal_id: {
          type: DataTypes.BIGINT,
          allowNull: true,
          references: {
            model: 'proposals',
            key: 'id',
          },
        },
        contract_code: {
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
        contract_type: {
          type: DataTypes.STRING(100),
          allowNull: true,
        },
        monthly_value: {
          type: DataTypes.DECIMAL(15, 2),
          allowNull: false,
        },
        total_value: {
          type: DataTypes.DECIMAL(15, 2),
          allowNull: false,
        },
        currency: {
          type: DataTypes.STRING(3),
          defaultValue: 'BRL',
        },
        billing_cycle: {
          type: DataTypes.ENUM('monthly', 'quarterly', 'semiannual', 'annual', 'one_time'),
          defaultValue: 'monthly',
        },
        payment_method: {
          type: DataTypes.STRING(50),
          allowNull: true,
        },
        status: {
          type: DataTypes.ENUM('active', 'suspended', 'cancelled', 'expired', 'completed'),
          defaultValue: 'active',
        },
        start_date: {
          type: DataTypes.DATE,
          allowNull: false,
        },
        end_date: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        next_billing_date: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        auto_renewal: {
          type: DataTypes.BOOLEAN,
          defaultValue: false,
        },
        cancellation_date: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        cancellation_reason: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        terms: {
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
        tableName: 'contracts',
        timestamps: true,
        underscored: true,
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
        indexes: [
          { fields: ['client_id'] },
          { fields: ['proposal_id'] },
          { fields: ['contract_code'], unique: true },
          { fields: ['status'] },
          { fields: ['next_billing_date'] },
          { fields: ['end_date'] },
        ],
      }
    );

    return this;
  }

  static associate(models) {
    this.belongsTo(models.Client, { foreignKey: 'client_id', as: 'client' });
    this.belongsTo(models.Proposal, { foreignKey: 'proposal_id', as: 'proposal' });
    this.hasMany(models.Transaction, { foreignKey: 'contract_id', as: 'transactions' });
  }
}
