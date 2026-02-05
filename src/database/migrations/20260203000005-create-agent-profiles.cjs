'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('agent_profiles', {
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

      agent_code: {
        type: Sequelize.STRING(20),
        allowNull: false,
        unique: true,
      },

      department: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },

      position: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },

      supervisor_id: {
        type: Sequelize.BIGINT,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },

      hire_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },

      status: {
        type: Sequelize.STRING(30),
        defaultValue: 'active',
      },

      work_schedule: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },

      salary: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
      },

      commission_rate: {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true,
      },

      metadata: {
        type: Sequelize.JSON,
        defaultValue: {},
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

    await queryInterface.addIndex('agent_profiles', ['user_id']);
    await queryInterface.addIndex('agent_profiles', ['agent_code']);
    await queryInterface.addIndex('agent_profiles', ['supervisor_id']);
    await queryInterface.addIndex('agent_profiles', ['status']);
    await queryInterface.addIndex('agent_profiles', ['department']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('agent_profiles');
  }
};
