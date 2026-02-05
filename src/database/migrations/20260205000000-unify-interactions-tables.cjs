'use strict';

/**
 * MIGRATION: UNIFICAÇÃO TOTAL DAS TABELAS DE INTERAÇÕES
 *
 * Objetivo: Manter client_interactions como ÚNICA tabela de interações
 * - Adicionar colunas faltantes da tabela 'interactions' na 'client_interactions'
 * - Migrar dados (se existir) da tabela 'interactions' para 'client_interactions'
 * - Dropar tabela 'interactions'
 *
 * Result: 100% sincronismo entre client_interactions ↔ client_journey
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Renomear agent_id para user_id (padronizar nomenclatura)
    await queryInterface.renameColumn('client_interactions', 'agent_id', 'user_id');

    // 2. Renomear interaction_type para type (padronizar nomenclatura)
    await queryInterface.renameColumn('client_interactions', 'interaction_type', 'type');

    // 3. Renomear follow_up_date para next_followup_at (padronizar)
    await queryInterface.renameColumn('client_interactions', 'follow_up_date', 'next_followup_at');

    // 4. Atualizar ENUM de 'type' para incluir todos os tipos
    await queryInterface.changeColumn('client_interactions', 'type', {
      type: Sequelize.ENUM(
        'call',
        'email',
        'whatsapp',
        'sms',
        'meeting',
        'visit',
        'video_call',
        'chat',
        'note',
        'other',
        'status_change',
        'system'
      ),
      allowNull: false,
      comment: 'Tipo de interação'
    });

    // 5. Adicionar colunas 'old_status' e 'new_status'
    await queryInterface.addColumn('client_interactions', 'old_status', {
      type: Sequelize.STRING(50),
      allowNull: true,
      comment: 'Status anterior (para status_change)'
    });

    await queryInterface.addColumn('client_interactions', 'new_status', {
      type: Sequelize.STRING(50),
      allowNull: true,
      comment: 'Novo status (para status_change)'
    });

    // 6. Adicionar coluna 'is_private'
    await queryInterface.addColumn('client_interactions', 'is_private', {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
      comment: 'Nota privada apenas para o agente'
    });

    // 7. Tornar 'direction' nullable (nem todas interações têm direção)
    await queryInterface.changeColumn('client_interactions', 'direction', {
      type: Sequelize.ENUM('inbound', 'outbound'),
      allowNull: true,
      comment: 'Direção da interação (entrada/saída) - aplicável para call, email, whatsapp'
    });

    // 8. Atualizar ENUM de 'outcome' para incluir todos os resultados
    await queryInterface.changeColumn('client_interactions', 'outcome', {
      type: Sequelize.ENUM(
        'positive',
        'negative',
        'neutral',
        'no_answer',
        'scheduled',
        'successful',
        'busy',
        'interested',
        'not_interested',
        'callback_requested',
        'rejected',
        'voicemail',
        'other',
        'completed',
        'cancelled'
      ),
      allowNull: true,
      comment: 'Resultado da interação'
    });

    // 9. Adicionar índice para outcome
    await queryInterface.addIndex('client_interactions', ['outcome'], {
      name: 'idx_client_interactions_outcome'
    });

    // 10. Migrar dados da tabela 'interactions' para 'client_interactions' (se existir)
    const [tables] = await queryInterface.sequelize.query(
      "SHOW TABLES LIKE 'interactions'"
    );

    if (tables.length > 0) {
      // Copiar dados
      await queryInterface.sequelize.query(`
        INSERT INTO client_interactions (
          client_id,
          user_id,
          type,
          direction,
          subject,
          description,
          outcome,
          duration_minutes,
          scheduled_at,
          completed_at,
          next_followup_at,
          old_status,
          new_status,
          metadata,
          is_private,
          created_at,
          updated_at,
          deleted_at
        )
        SELECT
          client_id,
          user_id,
          type,
          direction,
          subject,
          description,
          outcome,
          duration_minutes,
          scheduled_at,
          completed_at,
          next_followup_at,
          old_status,
          new_status,
          metadata,
          is_private,
          created_at,
          updated_at,
          deleted_at
        FROM interactions
        WHERE NOT EXISTS (
          SELECT 1 FROM client_interactions ci
          WHERE ci.client_id = interactions.client_id
            AND ci.created_at = interactions.created_at
        )
      `);

      // 11. Dropar tabela 'interactions'
      await queryInterface.dropTable('interactions');
    }

    console.log('✅ [Migration] Tabelas de interações unificadas com sucesso!');
  },

  async down(queryInterface, Sequelize) {
    // Reverter é complexo, melhor não fazer
    throw new Error('Esta migration não pode ser revertida. Restaure de backup se necessário.');
  }
};
