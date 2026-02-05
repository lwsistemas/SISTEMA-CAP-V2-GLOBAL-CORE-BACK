'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('clients', {
      id: {
        type: Sequelize.BIGINT,
        autoIncrement: true,
        primaryKey: true
      },

      // Dados pessoais
      full_name: {
        type: Sequelize.STRING(150),
        allowNull: false
      },
      social_name: Sequelize.STRING(150),
      cpf: {
        type: Sequelize.STRING(14),
        allowNull: false,
        unique: true
      },
      rg: Sequelize.STRING(30),
      birth_date: Sequelize.DATEONLY,
      gender: Sequelize.STRING(20),

      // Contato
      email: {
        type: Sequelize.STRING(150),
        allowNull: false,
        unique: true
      },
      phone: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      phone_secondary: Sequelize.STRING(50),

      // Endereço
      address_street: Sequelize.STRING(150),
      address_number: Sequelize.STRING(20),
      address_complement: Sequelize.STRING(100),
      address_neighborhood: Sequelize.STRING(100),
      address_city: Sequelize.STRING(100),
      address_state: Sequelize.STRING(2),
      address_zipcode: Sequelize.STRING(20),

      // Status do cliente no funil
      status: {
        type: Sequelize.ENUM(
          'lead',         // Primeiro contato
          'prospect',     // Qualificado
          'negotiation',  // Em negociação
          'customer',     // Fechou negócio
          'active',       // Contrato ativo
          'at_risk',      // Risco de churn
          'inactive',     // Parou de usar
          'churned',      // Cancelou
          'win_back',     // Tentando reativar
          'reactivated'   // Voltou
        ),
        defaultValue: 'lead'
      },

      // Origem do lead
      source: {
        type: Sequelize.STRING(50),
        allowNull: true,
        comment: 'facebook, google, indication, organic, etc'
      },

      // Segmentação
      segment: {
        type: Sequelize.ENUM('premium', 'standard', 'basic'),
        defaultValue: 'standard'
      },

      // Métricas financeiras
      lifetime_value: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0.00,
        comment: 'Valor total já gasto pelo cliente'
      },
      average_ticket: {
        type: Sequelize.DECIMAL(10, 2),
        defaultValue: 0.00,
        comment: 'Ticket médio'
      },

      // Datas importantes
      first_contact_at: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Primeira interação'
      },
      qualified_at: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Quando virou prospect'
      },
      converted_at: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Quando virou cliente'
      },
      last_purchase_at: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Última compra'
      },
      churned_at: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Quando cancelou'
      },

      // Score de risco
      churn_risk_score: {
        type: Sequelize.DECIMAL(3, 2),
        defaultValue: 0.00,
        comment: 'Score de 0 a 1 do risco de churn'
      },

      // Agente responsável
      assigned_to: {
        type: Sequelize.BIGINT,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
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

    // Índices para performance
    await queryInterface.addIndex('clients', ['cpf']);
    await queryInterface.addIndex('clients', ['email']);
    await queryInterface.addIndex('clients', ['status']);
    await queryInterface.addIndex('clients', ['source']);
    await queryInterface.addIndex('clients', ['segment']);
    await queryInterface.addIndex('clients', ['assigned_to']);
    await queryInterface.addIndex('clients', ['churn_risk_score']);
    await queryInterface.addIndex('clients', ['deleted_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('clients');
  }
};
