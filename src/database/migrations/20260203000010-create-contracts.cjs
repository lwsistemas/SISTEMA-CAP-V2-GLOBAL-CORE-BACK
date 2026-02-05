'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('contracts', {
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

      proposal_id: {
        type: Sequelize.BIGINT,
        allowNull: true,
        references: {
          model: 'proposals',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },

      // Código do contrato
      contract_number: {
        type: Sequelize.STRING(50),
        allowNull: false,
        unique: true,
        comment: 'Número único do contrato'
      },

      // Plano contratado
      plan: {
        type: Sequelize.STRING(100),
        allowNull: false,
        comment: 'Nome do plano (premium, standard, basic)'
      },

      // Valores
      value: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
        comment: 'Valor do contrato'
      },
      setup_fee: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0.00,
        comment: 'Taxa de adesão'
      },

      // Ciclo de cobrança
      billing_cycle: {
        type: Sequelize.ENUM('monthly', 'quarterly', 'semiannual', 'yearly'),
        defaultValue: 'monthly'
      },

      // Período
      start_date: {
        type: Sequelize.DATE,
        allowNull: false,
        comment: 'Data de início'
      },
      end_date: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Data de término (null = indeterminado)'
      },

      // Status
      status: {
        type: Sequelize.ENUM(
          'draft',        // Rascunho
          'active',       // Ativo
          'suspended',    // Suspenso
          'cancelled',    // Cancelado
          'expired',      // Expirado
          'pending'       // Pendente aprovação
        ),
        defaultValue: 'draft'
      },

      // Renovação automática
      auto_renew: {
        type: Sequelize.BOOLEAN,
        defaultValue: true
      },

      // Forma de pagamento
      payment_method: {
        type: Sequelize.ENUM('credit_card', 'boleto', 'pix', 'bank_transfer', 'cash'),
        allowNull: false
      },

      // Dia de vencimento
      due_day: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 5,
        comment: 'Dia do mês para vencimento'
      },

      // Observações
      notes: {
        type: Sequelize.TEXT,
        allowNull: true
      },

      // Cancelamento
      cancelled_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      cancellation_reason: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      cancelled_by: {
        type: Sequelize.BIGINT,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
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

    await queryInterface.addIndex('contracts', ['client_id']);
    await queryInterface.addIndex('contracts', ['proposal_id']);
    await queryInterface.addIndex('contracts', ['contract_number']);
    await queryInterface.addIndex('contracts', ['status']);
    await queryInterface.addIndex('contracts', ['start_date']);
    await queryInterface.addIndex('contracts', ['end_date']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('contracts');
  }
};
