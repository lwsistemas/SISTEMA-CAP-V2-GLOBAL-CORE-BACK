/**
 * Migration: Adiciona campos de aceite de lead e timing de atendimento
 *
 * CLIENTS:
 * - accepted_agent_id: Agente que ACEITOU o lead (pode ser diferente do assigned)
 * - accepted_at: Quando foi aceito
 * - assigned_at: Quando foi atribuído (distribuição automática ou manual)
 *
 * CLIENT_INTERACTIONS:
 * - call_started_at: Início da chamada (timing em tempo real)
 * - call_ended_at: Fim da chamada
 */

module.exports = {
  async up(queryInterface, Sequelize) {
  // 1. Adiciona campos em CLIENTS
  await queryInterface.addColumn('clients', 'accepted_agent_id', {
    type: Sequelize.BIGINT,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id',
    },
    onUpdate: 'CASCADE',
    onDelete: 'SET NULL',
    comment: 'Agente que ACEITOU o lead (pode ser igual ao assigned_agent_id ou diferente se redistribuído)',
  });

  await queryInterface.addColumn('clients', 'accepted_at', {
    type: Sequelize.DATE,
    allowNull: true,
    comment: 'Data/hora em que o lead foi aceito pelo agente',
  });

  await queryInterface.addColumn('clients', 'assigned_at', {
    type: Sequelize.DATE,
    allowNull: true,
    comment: 'Data/hora em que o lead foi atribuído ao agente',
  });

  // 2. Adiciona campos em CLIENT_INTERACTIONS (timing de atendimento)
  await queryInterface.addColumn('client_interactions', 'call_started_at', {
    type: Sequelize.DATE,
    allowNull: true,
    comment: 'Início da chamada/atendimento (para cálculo de duração em tempo real)',
  });

  await queryInterface.addColumn('client_interactions', 'call_ended_at', {
    type: Sequelize.DATE,
    allowNull: true,
    comment: 'Fim da chamada/atendimento',
  });

  // 3. Cria índices para performance
  await queryInterface.addIndex('clients', ['accepted_agent_id'], {
    name: 'idx_clients_accepted_agent',
  });

  await queryInterface.addIndex('clients', ['assigned_at'], {
    name: 'idx_clients_assigned_at',
  });

  await queryInterface.addIndex('clients', ['accepted_at'], {
    name: 'idx_clients_accepted_at',
  });

  await queryInterface.addIndex('client_interactions', ['call_started_at'], {
    name: 'idx_interactions_call_started',
  });

  await queryInterface.addIndex('client_interactions', ['call_ended_at'], {
    name: 'idx_interactions_call_ended',
  });

  // 4. Migra dados existentes: se assigned_agent_id existe, copia para assigned_at
  await queryInterface.sequelize.query(`
    UPDATE clients
    SET assigned_at = created_at
    WHERE assigned_agent_id IS NOT NULL
      AND assigned_at IS NULL
  `);
  },

  async down(queryInterface, Sequelize) {
  // Remove índices
  await queryInterface.removeIndex('clients', 'idx_clients_accepted_agent');
  await queryInterface.removeIndex('clients', 'idx_clients_assigned_at');
  await queryInterface.removeIndex('clients', 'idx_clients_accepted_at');
  await queryInterface.removeIndex('client_interactions', 'idx_interactions_call_started');
  await queryInterface.removeIndex('client_interactions', 'idx_interactions_call_ended');

  // Remove colunas
  await queryInterface.removeColumn('clients', 'accepted_agent_id');
  await queryInterface.removeColumn('clients', 'accepted_at');
  await queryInterface.removeColumn('clients', 'assigned_at');
  await queryInterface.removeColumn('client_interactions', 'call_started_at');
  await queryInterface.removeColumn('client_interactions', 'call_ended_at');
  }
};
