'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('user_auth', 'first_access_token', {
      type: Sequelize.STRING(6),
      allowNull: true,
      comment: 'Token de 6 dígitos para primeiro acesso via WhatsApp'
    });

    await queryInterface.addColumn('user_auth', 'first_access_token_expires', {
      type: Sequelize.DATE,
      allowNull: true,
      comment: 'Data de expiração do token de primeiro acesso (10 minutos)'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('user_auth', 'first_access_token');
    await queryInterface.removeColumn('user_auth', 'first_access_token_expires');
  }
};
