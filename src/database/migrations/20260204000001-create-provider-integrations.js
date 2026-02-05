export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('provider_integrations', {
    id: {
      type: Sequelize.UUID,
      defaultValue: Sequelize.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    brand_id: {
      type: Sequelize.UUID,
      allowNull: false,
      comment: 'Marca associada a esta integração'
    },
    name: {
      type: Sequelize.STRING(255),
      allowNull: false,
      comment: 'Nome descritivo da integração'
    },
    endpoint: {
      type: Sequelize.STRING(500),
      allowNull: false,
      comment: 'URL do endpoint de destino'
    },
    method: {
      type: Sequelize.ENUM('GET', 'POST', 'PUT', 'PATCH', 'DELETE'),
      allowNull: false,
      defaultValue: 'POST',
      comment: 'Método HTTP'
    },
    auth_type: {
      type: Sequelize.ENUM('none', 'bearer', 'basic', 'header', 'api_key'),
      allowNull: false,
      defaultValue: 'none',
      comment: 'Tipo de autenticação'
    },
    auth_config: {
      type: Sequelize.TEXT,
      allowNull: true,
      comment: 'Configuração de auth (JSON criptografado)'
    },
    rate_limit: {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 60,
      comment: 'Requisições por minuto'
    },
    batch_size: {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 1,
      comment: 'Tamanho do lote para envio'
    },
    timeout_ms: {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 5000,
      comment: 'Timeout em milissegundos'
    },
    active: {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true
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

  await queryInterface.addIndex('provider_integrations', ['brand_id']);
  await queryInterface.addIndex('provider_integrations', ['active']);
  await queryInterface.addIndex('provider_integrations', ['brand_id', 'active']);
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('provider_integrations');
}
