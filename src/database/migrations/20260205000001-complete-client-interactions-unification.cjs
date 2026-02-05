'use strict';

/**
 * MIGRATION: Completar unificação de client_interactions
 * Adiciona apenas as colunas que faltam
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Renomear interaction_type para type
    await queryInterface.renameColumn('client_interactions', 'interaction_type', 'type');

    // 2. Renomear follow_up_date para next_followup_at
    await queryInterface.renameColumn('client_interactions', 'follow_up_date', 'next_followup_at');

    // 3. Adicionar colunas 'old_status' e 'new_status'
    await queryInterface.addColumn('client_interactions', 'old_status', {
      type: Sequelize.STRING(50),
      allowNull: true,
      after: 'metadata'
    });

    await queryInterface.addColumn('client_interactions', 'new_status', {
      type: Sequelize.STRING(50),
      allowNull: true,
      after: 'old_status'
    });

    // 4. Adicionar coluna 'is_private'
    await queryInterface.addColumn('client_interactions', 'is_private', {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
      after: 'new_status'
    });

    // 5. Adicionar índice para outcome
    await queryInterface.addIndex('client_interactions', ['outcome'], {
      name: 'idx_client_interactions_outcome'
    });

    // 6. Dropar tabela 'interactions' se existir
    const [tables] = await queryInterface.sequelize.query(
      "SHOW TABLES LIKE 'interactions'"
    );

    if (tables.length > 0) {
      await queryInterface.dropTable('interactions');
    }

    console.log('✅ [Migration] Tabela client_interactions unificada e atualizada!');
  },

  async down(queryInterface, Sequelize) {
    throw new Error('Esta migration não pode ser revertida.');
  }
};
