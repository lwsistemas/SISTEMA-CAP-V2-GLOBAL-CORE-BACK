'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Adicionar colunas do modelo que não existem na migration original
    await queryInterface.addColumn('client_scores', 'nps_category', {
      type: Sequelize.ENUM('detractor', 'passive', 'promoter'),
      allowNull: true
    });

    await queryInterface.addColumn('client_scores', 'churn_risk_score', {
      type: Sequelize.DECIMAL(3, 2),
      allowNull: true
    });

    await queryInterface.addColumn('client_scores', 'churn_risk_level', {
      type: Sequelize.ENUM('low', 'medium', 'high', 'critical'),
      allowNull: true
    });

    await queryInterface.addColumn('client_scores', 'satisfaction_score', {
      type: Sequelize.DECIMAL(5, 2),
      allowNull: true
    });

    await queryInterface.addColumn('client_scores', 'response_rate', {
      type: Sequelize.DECIMAL(5, 2),
      allowNull: true
    });

    await queryInterface.addColumn('client_scores', 'feature_adoption_score', {
      type: Sequelize.DECIMAL(5, 2),
      allowNull: true
    });

    await queryInterface.addColumn('client_scores', 'days_since_last_interaction', {
      type: Sequelize.INTEGER,
      allowNull: true
    });

    await queryInterface.addColumn('client_scores', 'total_interactions', {
      type: Sequelize.INTEGER,
      defaultValue: 0
    });

    await queryInterface.addColumn('client_scores', 'successful_interactions', {
      type: Sequelize.INTEGER,
      defaultValue: 0
    });

    await queryInterface.addColumn('client_scores', 'contract_compliance', {
      type: Sequelize.DECIMAL(5, 2),
      allowNull: true
    });

    await queryInterface.addColumn('client_scores', 'payment_punctuality', {
      type: Sequelize.DECIMAL(5, 2),
      allowNull: true
    });

    await queryInterface.addColumn('client_scores', 'last_calculated_at', {
      type: Sequelize.DATE,
      allowNull: true
    });

    await queryInterface.addColumn('client_scores', 'metadata', {
      type: Sequelize.JSON,
      allowNull: true
    });

    // Modificar engagement_score e health_score para DECIMAL(5,2)
    await queryInterface.changeColumn('client_scores', 'engagement_score', {
      type: Sequelize.DECIMAL(5, 2),
      allowNull: true
    });

    await queryInterface.changeColumn('client_scores', 'health_score', {
      type: Sequelize.DECIMAL(5, 2),
      allowNull: true
    });

    await queryInterface.changeColumn('client_scores', 'upsell_score', {
      type: Sequelize.DECIMAL(5, 2),
      allowNull: true
    });

    // Renomear calculated_at para last_calculated_at (se ainda não foi)
    // await queryInterface.renameColumn('client_scores', 'calculated_at', 'last_calculated_at');

    // Adicionar índices
    await queryInterface.addIndex('client_scores', ['churn_risk_level']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex('client_scores', ['churn_risk_level']);

    await queryInterface.removeColumn('client_scores', 'nps_category');
    await queryInterface.removeColumn('client_scores', 'churn_risk_score');
    await queryInterface.removeColumn('client_scores', 'churn_risk_level');
    await queryInterface.removeColumn('client_scores', 'satisfaction_score');
    await queryInterface.removeColumn('client_scores', 'response_rate');
    await queryInterface.removeColumn('client_scores', 'feature_adoption_score');
    await queryInterface.removeColumn('client_scores', 'days_since_last_interaction');
    await queryInterface.removeColumn('client_scores', 'total_interactions');
    await queryInterface.removeColumn('client_scores', 'successful_interactions');
    await queryInterface.removeColumn('client_scores', 'contract_compliance');
    await queryInterface.removeColumn('client_scores', 'payment_punctuality');
    await queryInterface.removeColumn('client_scores', 'last_calculated_at');
    await queryInterface.removeColumn('client_scores', 'metadata');
  }
};
