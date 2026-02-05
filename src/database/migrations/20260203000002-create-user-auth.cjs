'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('user_auth', {
      id: {
        type: Sequelize.BIGINT,
        autoIncrement: true,
        primaryKey: true
      },

      user_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        unique: true,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },

      password_hash: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },

      refresh_token: {
        type: Sequelize.TEXT,
        allowNull: true,
      },

      last_login: {
        type: Sequelize.DATE,
        allowNull: true,
      },

      login_attempts: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },

      blocked_until: {
        type: Sequelize.DATE,
        allowNull: true,
      },

      password_reset_token: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },

      password_reset_expires: {
        type: Sequelize.DATE,
        allowNull: true,
      },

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

    await queryInterface.addIndex('user_auth', ['user_id']);
    await queryInterface.addIndex('user_auth', ['password_reset_token']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('user_auth');
  }
};
