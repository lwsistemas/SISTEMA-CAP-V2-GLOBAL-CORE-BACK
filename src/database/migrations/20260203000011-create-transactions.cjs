'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('transactions', {
      id: {
        type: Sequelize.BIGINT,
        autoIncrement: true,
        primaryKey: true
      },

      client_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: 'clients',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },

      contract_id: {
        type: Sequelize.BIGINT,
        allowNull: true,
        references: {
          model: 'contracts',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },

      // Código da transação
      transaction_code: {
        type: Sequelize.STRING(100),
        allowNull: false,
        unique: true,
        comment: 'Código único da transação'
      },

      // Tipo
      type: {
        type: Sequelize.ENUM(
          'payment',      // Pagamento
          'refund',       // Reembolso
          'chargeback',   // Estorno
          'adjustment',   // Ajuste
          'bonus',        // Bônus
          'penalty'       // Multa
        ),
        allowNull: false
      },

      // Valores
      value: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false
      },
      discount: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0.00
      },
      interest: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0.00,
        comment: 'Juros por atraso'
      },
      fine: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0.00,
        comment: 'Multa por atraso'
      },
      final_value: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
        comment: 'Valor final'
      },

      // Status
      status: {
        type: Sequelize.ENUM(
          'pending',        // Pendente
          'processing',     // Processando
          'paid',           // Pago
          'failed',         // Falhou
          'cancelled',      // Cancelado
          'refunded',       // Reembolsado
          'overdue'         // Atrasado
        ),
        defaultValue: 'pending'
      },

      // Forma de pagamento
      payment_method: {
        type: Sequelize.ENUM('credit_card', 'boleto', 'pix', 'bank_transfer', 'cash'),
        allowNull: false
      },

      // Datas
      due_date: {
        type: Sequelize.DATE,
        allowNull: false,
        comment: 'Data de vencimento'
      },
      paid_at: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Data do pagamento'
      },

      // IDs externos (gateway de pagamento)
      external_id: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'ID no gateway de pagamento'
      },
      gateway: {
        type: Sequelize.STRING(50),
        allowNull: true,
        comment: 'stripe, pagseguro, mercadopago, etc'
      },

      // Descrição
      description: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true
      },

      // Link do boleto/PIX
      payment_url: {
        type: Sequelize.STRING(500),
        allowNull: true
      },

      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      deleted_at: Sequelize.DATE
    });

    await queryInterface.addIndex('transactions', ['client_id']);
    await queryInterface.addIndex('transactions', ['contract_id']);
    await queryInterface.addIndex('transactions', ['transaction_code']);
    await queryInterface.addIndex('transactions', ['status']);
    await queryInterface.addIndex('transactions', ['due_date']);
    await queryInterface.addIndex('transactions', ['paid_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('transactions');
  }
};
