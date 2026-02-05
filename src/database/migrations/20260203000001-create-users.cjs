'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('users', {
      id: {
        type: Sequelize.BIGINT,
        autoIncrement: true,
        primaryKey: true
      },

      full_name: {
        type: Sequelize.STRING(150),
        allowNull: false
      },
      social_name: Sequelize.STRING(150),
      gender: Sequelize.STRING(20),
      birth_date: Sequelize.DATEONLY,

      cpf: {
        type: Sequelize.STRING(14),
        allowNull: false,
        unique: true
      },
      rg: Sequelize.STRING(30),
      rg_issuer: Sequelize.STRING(30),
      rg_state: Sequelize.STRING(2),

      mother_name: Sequelize.STRING(150),
      father_name: Sequelize.STRING(150),

      email: {
        type: Sequelize.STRING(150),
        allowNull: false,
        unique: true
      },
      phone: Sequelize.STRING(50),
      emergency_contact: Sequelize.STRING(150),
      emergency_phone: Sequelize.STRING(50),

      address_street: Sequelize.STRING(150),
      address_number: Sequelize.STRING(20),
      address_complement: Sequelize.STRING(100),
      address_neighborhood: Sequelize.STRING(100),
      address_city: Sequelize.STRING(100),
      address_state: Sequelize.STRING(2),
      address_zipcode: Sequelize.STRING(20),
      address_country: Sequelize.STRING(50),

      status: {
        type: Sequelize.STRING(30),
        defaultValue: 'active'
      },
      hired_at: Sequelize.DATEONLY,
      terminated_at: Sequelize.DATEONLY,
      termination_reason: Sequelize.STRING(255),

      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      deleted_at: Sequelize.DATE
    });

    // Índices para performance
    await queryInterface.addIndex('users', ['cpf']);
    await queryInterface.addIndex('users', ['email']);
    await queryInterface.addIndex('users', ['status']);
    await queryInterface.addIndex('users', ['deleted_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('users');
  }
};
