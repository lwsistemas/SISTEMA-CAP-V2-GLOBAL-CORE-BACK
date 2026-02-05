export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('provider_formulas', {
    id: {
      type: Sequelize.UUID,
      defaultValue: Sequelize.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    provider_id: {
      type: Sequelize.UUID,
      allowNull: false,
      references: {
        model: 'provider_integrations',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
      comment: 'Integração associada'
    },
    version: {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 1,
      comment: 'Versão da fórmula'
    },
    payload_template: {
      type: Sequelize.TEXT,
      allowNull: false,
      comment: 'Template do payload em JSON'
    },
    rules: {
      type: Sequelize.TEXT,
      allowNull: true,
      comment: 'Regras de transformação e validação (JSON)'
    },
    active: {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Apenas uma versão ativa por provider'
    },
    created_by: {
      type: Sequelize.UUID,
      allowNull: true,
      comment: 'Usuário que criou'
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

  await queryInterface.addIndex('provider_formulas', ['provider_id']);
  await queryInterface.addIndex('provider_formulas', ['provider_id', 'active']);
  await queryInterface.addIndex('provider_formulas', ['provider_id', 'version'], { unique: true });
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('provider_formulas');
}
