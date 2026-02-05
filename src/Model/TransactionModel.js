import { DataTypes, Model } from 'sequelize';

export default class Transaction extends Model {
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
        contract_id: {
          type: DataTypes.BIGINT,
          allowNull: true,
          references: {
            model: 'contracts',
            key: 'id',
          },
        },
        transaction_code: {
          type: DataTypes.STRING(50),
          allowNull: false,
          unique: true,
        },
        transaction_type: {
          type: DataTypes.ENUM('invoice', 'payment', 'refund', 'adjustment', 'credit', 'debit'),
          allowNull: false,
        },
        description: {
          type: DataTypes.STRING(255),
          allowNull: true,
        },
        amount: {
          type: DataTypes.DECIMAL(15, 2),
          allowNull: false,
        },
        currency: {
          type: DataTypes.STRING(3),
          defaultValue: 'BRL',
        },
        status: {
          type: DataTypes.ENUM('pending', 'processing', 'paid', 'failed', 'cancelled', 'refunded', 'overdue'),
          defaultValue: 'pending',
        },
        payment_method: {
          type: DataTypes.STRING(50),
          allowNull: true,
        },
        due_date: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        paid_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        reference_date: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        interest: {
          type: DataTypes.DECIMAL(15, 2),
          defaultValue: 0.0,
        },
        fine: {
          type: DataTypes.DECIMAL(15, 2),
          defaultValue: 0.0,
        },
        discount: {
          type: DataTypes.DECIMAL(15, 2),
          defaultValue: 0.0,
        },
        total_amount: {
          type: DataTypes.DECIMAL(15, 2),
          allowNull: false,
        },
        external_gateway: {
          type: DataTypes.STRING(50),
          allowNull: true,
        },
        external_transaction_id: {
          type: DataTypes.STRING(100),
          allowNull: true,
        },
        payment_link: {
          type: DataTypes.STRING(500),
          allowNull: true,
        },
        invoice_url: {
          type: DataTypes.STRING(500),
          allowNull: true,
        },
        notes: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        metadata: {
          type: DataTypes.JSON,
          allowNull: true,
        },
      },
      {
        sequelize,
        tableName: 'transactions',
        timestamps: true,
        underscored: true,
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
        indexes: [
          { fields: ['client_id'] },
          { fields: ['contract_id'] },
          { fields: ['transaction_code'], unique: true },
          { fields: ['status'] },
          { fields: ['due_date'] },
          { fields: ['paid_at'] },
          { fields: ['external_transaction_id'] },
        ],
      }
    );

    return this;
  }

  static associate(models) {
    this.belongsTo(models.Client, { foreignKey: 'client_id', as: 'client' });
    this.belongsTo(models.Contract, { foreignKey: 'contract_id', as: 'contract' });
  }
}
