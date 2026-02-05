'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('users', 'first_login', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Indica se é o primeiro login do usuário (precisa trocar senha)'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('users', 'first_login');
  }
};
