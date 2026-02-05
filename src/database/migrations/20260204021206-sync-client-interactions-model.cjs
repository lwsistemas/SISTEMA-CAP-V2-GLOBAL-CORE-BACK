'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Verificar se colunas existem antes de renomear
    const tableInfo = await queryInterface.describeTable('client_interactions');

    if (tableInfo.type) {
      await queryInterface.renameColumn('client_interactions', 'type', 'interaction_type');
    }

    if (tableInfo.duration) {
      await queryInterface.renameColumn('client_interactions', 'duration', 'duration_minutes');
    }

    // Adicionar colunas faltantes (verificar se já existem)
    if (!tableInfo.follow_up_required) {
      await queryInterface.addColumn('client_interactions', 'follow_up_required', {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      });
    }

    if (!tableInfo.follow_up_date) {
      await queryInterface.addColumn('client_interactions', 'follow_up_date', {
        type: Sequelize.DATE,
        allowNull: true
      });
    }

    if (!tableInfo.recording_url) {
      await queryInterface.addColumn('client_interactions', 'recording_url', {
        type: Sequelize.STRING(500),
        allowNull: true
      });
    }

    if (!tableInfo.metadata) {
      await queryInterface.addColumn('client_interactions', 'metadata', {
        type: Sequelize.JSON,
        allowNull: true
      });
    }

    // Modificar subject para permitir NULL
    await queryInterface.changeColumn('client_interactions', 'subject', {
      type: Sequelize.STRING(255),
      allowNull: true
    });

    // Modificar direction para permitir NULL com default
    await queryInterface.changeColumn('client_interactions', 'direction', {
      type: Sequelize.ENUM('inbound', 'outbound'),
      defaultValue: 'outbound',
      allowNull: true
    });

    // agent_id já tem FK configurada, não modificar

    // Adicionar índices
    await queryInterface.addIndex('client_interactions', ['follow_up_date']);
    await queryInterface.addIndex('client_interactions', ['completed_at']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex('client_interactions', ['follow_up_date']);
    await queryInterface.removeIndex('client_interactions', ['completed_at']);

    await queryInterface.removeColumn('client_interactions', 'follow_up_required');
    await queryInterface.removeColumn('client_interactions', 'follow_up_date');
    await queryInterface.removeColumn('client_interactions', 'recording_url');
    await queryInterface.removeColumn('client_interactions', 'metadata');

    await queryInterface.renameColumn('client_interactions', 'interaction_type', 'type');
    await queryInterface.renameColumn('client_interactions', 'duration_minutes', 'duration');
  }
};
