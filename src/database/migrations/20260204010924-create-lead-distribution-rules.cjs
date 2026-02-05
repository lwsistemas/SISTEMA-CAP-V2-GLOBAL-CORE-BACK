'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('lead_distribution_rules', {
      id: {
        type: Sequelize.BIGINT,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      rule_name: {
        type: Sequelize.STRING(100),
        allowNull: false,
        comment: 'Nome da regra (ex: Leads Google Ads SP)'
      },
      priority: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Prioridade da regra (maior número = maior prioridade)'
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },

      // === CONDIÇÕES (se nulo = qualquer valor) ===
      source: {
        type: Sequelize.STRING(50),
        allowNull: true,
        comment: 'Filtro por source (ex: website, facebook, google)'
      },
      campaign: {
        type: Sequelize.STRING(100),
        allowNull: true,
        comment: 'Filtro por campanha específica'
      },
      client_type: {
        type: Sequelize.ENUM('person', 'company'),
        allowNull: true,
        comment: 'Filtro por tipo de cliente'
      },
      segment: {
        type: Sequelize.STRING(50),
        allowNull: true,
        comment: 'Filtro por segmento'
      },

      // === AÇÃO ===
      target_team_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: 'teams',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
        comment: 'Time que receberá o lead'
      },
      distribution_method: {
        type: Sequelize.ENUM('round_robin', 'least_busy', 'random', 'manual'),
        allowNull: false,
        defaultValue: 'round_robin',
        comment: 'Método de distribuição entre agentes do time'
      },
      auto_assign: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Se true, atribui automaticamente a um agente. Se false, apenas notifica o time'
      },

      // === NOTIFICAÇÕES ===
      notify_agent: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Notificar agente atribuído'
      },
      notify_manager: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Notificar gerente do time'
      },

      // === VOIP (FASE 2) ===
      enable_auto_call: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Se true, dispara ligação automática via VoIP (requer contrato)'
      },

      // === METADATA ===
      conditions_json: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Condições avançadas em JSON para regras complexas'
      },

      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true
      }
    });

    // Índices
    await queryInterface.addIndex('lead_distribution_rules', ['is_active', 'priority'], {
      name: 'idx_distribution_rules_active_priority'
    });
    await queryInterface.addIndex('lead_distribution_rules', ['source'], {
      name: 'idx_distribution_rules_source'
    });
    await queryInterface.addIndex('lead_distribution_rules', ['target_team_id'], {
      name: 'idx_distribution_rules_team'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('lead_distribution_rules');
  }
};
