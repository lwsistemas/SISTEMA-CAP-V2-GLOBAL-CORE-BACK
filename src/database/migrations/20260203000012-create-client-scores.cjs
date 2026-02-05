'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('client_scores', {
      id: {
        type: Sequelize.BIGINT,
        autoIncrement: true,
        primaryKey: true
      },

      client_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        unique: true,
        references: {
          model: 'clients',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },

      // NPS (Net Promoter Score) - 0 a 10
      nps_score: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Score NPS de 0 a 10'
      },
      nps_comment: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      nps_date: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Data da última pesquisa NPS'
      },

      // Engagement Score (0 a 1)
      engagement_score: {
        type: Sequelize.DECIMAL(3, 2),
        defaultValue: 0.00,
        comment: 'Score de engajamento de 0 a 1'
      },
      last_login_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      total_logins: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      days_since_last_login: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },

      // Health Score (0 a 1) - Saúde geral do cliente
      health_score: {
        type: Sequelize.DECIMAL(3, 2),
        defaultValue: 0.50,
        comment: 'Score de saúde de 0 a 1'
      },

      // Churn Risk (0 a 1) - Risco de cancelamento
      churn_risk: {
        type: Sequelize.DECIMAL(3, 2),
        defaultValue: 0.00,
        comment: 'Risco de churn de 0 a 1 (1 = alto risco)'
      },
      churn_predicted_date: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Data prevista de churn'
      },
      churn_factors: {
        type: Sequelize.JSON,
        defaultValue: [],
        comment: 'Fatores que contribuem para o churn'
      },

      // Upsell Score (0 a 1) - Potencial de upgrade
      upsell_score: {
        type: Sequelize.DECIMAL(3, 2),
        defaultValue: 0.00,
        comment: 'Potencial de upsell de 0 a 1'
      },
      recommended_plan: {
        type: Sequelize.STRING(100),
        allowNull: true
      },

      // Lifetime Score (0 a 1) - Potencial de longevidade
      lifetime_score: {
        type: Sequelize.DECIMAL(3, 2),
        defaultValue: 0.50,
        comment: 'Score de tempo de vida esperado'
      },

      // Métricas de uso
      usage_frequency: {
        type: Sequelize.DECIMAL(5, 2),
        defaultValue: 0.00,
        comment: 'Frequência de uso (vezes por semana)'
      },
      feature_adoption: {
        type: Sequelize.DECIMAL(3, 2),
        defaultValue: 0.00,
        comment: 'Percentual de features utilizadas'
      },

      // Data do cálculo
      calculated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        comment: 'Última vez que os scores foram calculados'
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

    await queryInterface.addIndex('client_scores', ['client_id']);
    await queryInterface.addIndex('client_scores', ['churn_risk']);
    await queryInterface.addIndex('client_scores', ['health_score']);
    await queryInterface.addIndex('client_scores', ['upsell_score']);
    await queryInterface.addIndex('client_scores', ['nps_score']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('client_scores');
  }
};
