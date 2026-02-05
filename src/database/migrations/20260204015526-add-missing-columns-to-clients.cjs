'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Adicionar colunas faltantes do modelo ClientModel
    await queryInterface.addColumn('clients', 'external_id', {
      type: Sequelize.STRING(100),
      allowNull: true,
      unique: true
    });

    await queryInterface.addColumn('clients', 'client_type', {
      type: Sequelize.ENUM('person', 'company'),
      defaultValue: 'person',
      allowNull: false
    });

    await queryInterface.addColumn('clients', 'company_name', {
      type: Sequelize.STRING(150),
      allowNull: true
    });

    await queryInterface.addColumn('clients', 'trading_name', {
      type: Sequelize.STRING(150),
      allowNull: true
    });

    await queryInterface.addColumn('clients', 'cnpj', {
      type: Sequelize.STRING(18),
      allowNull: true
    });

    await queryInterface.addColumn('clients', 'mobile', {
      type: Sequelize.STRING(50),
      allowNull: true
    });

    await queryInterface.addColumn('clients', 'whatsapp', {
      type: Sequelize.STRING(50),
      allowNull: true
    });

    await queryInterface.addColumn('clients', 'address_country', {
      type: Sequelize.STRING(50),
      allowNull: true
    });

    await queryInterface.addColumn('clients', 'campaign', {
      type: Sequelize.STRING(100),
      allowNull: true
    });

    await queryInterface.addColumn('clients', 'industry', {
      type: Sequelize.STRING(100),
      allowNull: true
    });

    await queryInterface.addColumn('clients', 'company_size', {
      type: Sequelize.STRING(50),
      allowNull: true
    });

    await queryInterface.addColumn('clients', 'tags', {
      type: Sequelize.JSON,
      allowNull: true
    });

    await queryInterface.addColumn('clients', 'metadata', {
      type: Sequelize.JSON,
      allowNull: true
    });

    await queryInterface.addColumn('clients', 'reactivated_at', {
      type: Sequelize.DATE,
      allowNull: true
    });

    // Renomear coluna assigned_to para assigned_agent_id para padronizar com o modelo
    await queryInterface.renameColumn('clients', 'assigned_to', 'assigned_agent_id');

    // Modificar coluna cpf para permitir NULL (leads sem CPF)
    await queryInterface.changeColumn('clients', 'cpf', {
      type: Sequelize.STRING(14),
      allowNull: true,
      unique: false
    });

    // Modificar coluna phone para permitir NULL
    await queryInterface.changeColumn('clients', 'phone', {
      type: Sequelize.STRING(50),
      allowNull: true
    });

    // Modificar coluna email para permitir NULL (duplicatas controladas pela aplicação)
    await queryInterface.changeColumn('clients', 'email', {
      type: Sequelize.STRING(150),
      allowNull: false,
      unique: false
    });

    // Modificar coluna source para aceitar valores maiores
    await queryInterface.changeColumn('clients', 'source', {
      type: Sequelize.STRING(100),
      allowNull: true
    });

    // Modificar coluna segment para aceitar valores customizados
    await queryInterface.changeColumn('clients', 'segment', {
      type: Sequelize.STRING(50),
      allowNull: true
    });

    // Modificar lifetime_value para aceitar valores maiores
    await queryInterface.changeColumn('clients', 'lifetime_value', {
      type: Sequelize.DECIMAL(15, 2),
      defaultValue: 0.0
    });

    // Adicionar índices para novas colunas
    await queryInterface.addIndex('clients', ['external_id']);
    await queryInterface.addIndex('clients', ['cnpj']);
    await queryInterface.addIndex('clients', ['client_type']);
  },

  async down(queryInterface, Sequelize) {
    // Remover índices
    await queryInterface.removeIndex('clients', ['external_id']);
    await queryInterface.removeIndex('clients', ['cnpj']);
    await queryInterface.removeIndex('clients', ['client_type']);

    // Reverter alterações
    await queryInterface.renameColumn('clients', 'assigned_agent_id', 'assigned_to');

    await queryInterface.removeColumn('clients', 'external_id');
    await queryInterface.removeColumn('clients', 'client_type');
    await queryInterface.removeColumn('clients', 'company_name');
    await queryInterface.removeColumn('clients', 'trading_name');
    await queryInterface.removeColumn('clients', 'cnpj');
    await queryInterface.removeColumn('clients', 'mobile');
    await queryInterface.removeColumn('clients', 'whatsapp');
    await queryInterface.removeColumn('clients', 'address_country');
    await queryInterface.removeColumn('clients', 'campaign');
    await queryInterface.removeColumn('clients', 'industry');
    await queryInterface.removeColumn('clients', 'company_size');
    await queryInterface.removeColumn('clients', 'tags');
    await queryInterface.removeColumn('clients', 'metadata');
    await queryInterface.removeColumn('clients', 'reactivated_at');
  }
};
