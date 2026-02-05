'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('proposals', {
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

      agent_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },

      // Código único da proposta
      proposal_code: {
        type: Sequelize.STRING(50),
        allowNull: false,
        unique: true,
        comment: 'Código único da proposta (ex: PROP-2026-0001)'
      },

      // Conteúdo
      title: {
        type: Sequelize.STRING(200),
        allowNull: false
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },

      // Valores
      value: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
        comment: 'Valor original'
      },
      discount: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0.00,
        comment: 'Desconto aplicado'
      },
      discount_percentage: {
        type: Sequelize.DECIMAL(5, 2),
        defaultValue: 0.00,
        comment: 'Percentual de desconto'
      },
      final_value: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
        comment: 'Valor final com desconto'
      },

      // Status
      status: {
        type: Sequelize.ENUM(
          'draft',      // Rascunho
          'sent',       // Enviada
          'viewed',     // Cliente visualizou
          'accepted',   // Aceita
          'rejected',   // Rejeitada
          'expired',    // Expirada
          'cancelled'   // Cancelada
        ),
        defaultValue: 'draft'
      },

      // Itens da proposta (JSON)
      items: {
        type: Sequelize.JSON,
        defaultValue: [],
        comment: 'Array de itens da proposta'
      },

      // Condições
      payment_terms: {
        type: Sequelize.STRING(200),
        allowNull: true,
        comment: 'Condições de pagamento'
      },
      delivery_terms: {
        type: Sequelize.STRING(200),
        allowNull: true,
        comment: 'Condições de entrega'
      },

      // Validade
      valid_until: {
        type: Sequelize.DATE,
        allowNull: false,
        comment: 'Proposta válida até'
      },

      // Datas de controle
      sent_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      viewed_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      accepted_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      rejected_at: {
        type: Sequelize.DATE,
        allowNull: true
      },

      // Motivo de rejeição
      rejection_reason: {
        type: Sequelize.TEXT,
        allowNull: true
      },

      // Observações
      notes: {
        type: Sequelize.TEXT,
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

    await queryInterface.addIndex('proposals', ['client_id']);
    await queryInterface.addIndex('proposals', ['agent_id']);
    await queryInterface.addIndex('proposals', ['proposal_code']);
    await queryInterface.addIndex('proposals', ['status']);
    await queryInterface.addIndex('proposals', ['valid_until']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('proposals');
  }
};
