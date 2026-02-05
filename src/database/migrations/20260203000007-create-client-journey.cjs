'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('client_journey', {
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

      // Etapa do funil
      stage: {
        type: Sequelize.ENUM(
          'lead',
          'prospect',
          'negotiation',
          'customer',
          'retention',
          'churn_prevention',
          'win_back'
        ),
        allowNull: false
      },

      // Status da etapa
      status: {
        type: Sequelize.ENUM(
          'pending',
          'in_progress',
          'completed',
          'lost',
          'cancelled'
        ),
        defaultValue: 'pending'
      },

      // Responsável pela etapa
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

      // Detalhes
      title: {
        type: Sequelize.STRING(200),
        allowNull: false
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true
      },

      // Próxima ação
      next_action: {
        type: Sequelize.STRING(100),
        allowNull: true,
        comment: 'call, email, meeting, follow_up, etc'
      },
      next_action_date: {
        type: Sequelize.DATE,
        allowNull: true
      },

      // Datas de controle
      started_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      completed_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      due_date: {
        type: Sequelize.DATE,
        allowNull: true
      },

      // Prioridade
      priority: {
        type: Sequelize.ENUM('low', 'medium', 'high', 'urgent'),
        defaultValue: 'medium'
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

    await queryInterface.addIndex('client_journey', ['client_id']);
    await queryInterface.addIndex('client_journey', ['stage']);
    await queryInterface.addIndex('client_journey', ['status']);
    await queryInterface.addIndex('client_journey', ['assigned_to']);
    await queryInterface.addIndex('client_journey', ['next_action_date']);
    await queryInterface.addIndex('client_journey', ['priority']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('client_journey');
  }
};
