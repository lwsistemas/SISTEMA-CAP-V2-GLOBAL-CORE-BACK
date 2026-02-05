export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('provider_dispatch_logs', {
    id: {
      type: Sequelize.UUID,
      defaultValue: Sequelize.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    provider_id: {
      type: Sequelize.UUID,
      allowNull: false,
      comment: 'Integração utilizada'
    },
    formula_version: {
      type: Sequelize.INTEGER,
      allowNull: false,
      comment: 'Versão da fórmula utilizada'
    },
    entity_id: {
      type: Sequelize.UUID,
      allowNull: false,
      comment: 'ID da entidade (lead_id, etc)'
    },
    entity_type: {
      type: Sequelize.STRING(50),
      allowNull: false,
      defaultValue: 'lead',
      comment: 'Tipo da entidade'
    },
    status: {
      type: Sequelize.ENUM('success', 'failed', 'dead'),
      allowNull: false
    },
    request_hash: {
      type: Sequelize.STRING(64),
      allowNull: true,
      comment: 'Hash do request para deduplicação'
    },
    request_payload: {
      type: Sequelize.TEXT,
      allowNull: true,
      comment: 'Payload enviado (JSON)'
    },
    response_code: {
      type: Sequelize.INTEGER,
      allowNull: true
    },
    response_body: {
      type: Sequelize.TEXT,
      allowNull: true
    },
    error_message: {
      type: Sequelize.TEXT,
      allowNull: true
    },
    attempts: {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 1
    },
    executed_at: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
    },
    created_at: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
    }
  });

  await queryInterface.addIndex('provider_dispatch_logs', ['provider_id']);
  await queryInterface.addIndex('provider_dispatch_logs', ['entity_id']);
  await queryInterface.addIndex('provider_dispatch_logs', ['status']);
  await queryInterface.addIndex('provider_dispatch_logs', ['executed_at']);
  await queryInterface.addIndex('provider_dispatch_logs', ['request_hash']);
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('provider_dispatch_logs');
}
