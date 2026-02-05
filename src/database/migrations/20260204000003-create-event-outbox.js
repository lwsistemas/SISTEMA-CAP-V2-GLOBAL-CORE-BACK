export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('event_outbox', {
    id: {
      type: Sequelize.UUID,
      defaultValue: Sequelize.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    type: {
      type: Sequelize.STRING(100),
      allowNull: false,
      comment: 'Tipo do evento (ex: lead.captured)'
    },
    payload: {
      type: Sequelize.TEXT,
      allowNull: false,
      comment: 'Dados do evento (JSON)'
    },
    status: {
      type: Sequelize.ENUM('pending', 'published', 'failed'),
      allowNull: false,
      defaultValue: 'pending'
    },
    attempts: {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    max_attempts: {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 5
    },
    next_retry_at: {
      type: Sequelize.DATE,
      allowNull: true,
      comment: 'Próxima tentativa de processamento'
    },
    error_message: {
      type: Sequelize.TEXT,
      allowNull: true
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
    }
  });

  await queryInterface.addIndex('event_outbox', ['status']);
  await queryInterface.addIndex('event_outbox', ['next_retry_at']);
  await queryInterface.addIndex('event_outbox', ['type', 'status']);
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('event_outbox');
}
