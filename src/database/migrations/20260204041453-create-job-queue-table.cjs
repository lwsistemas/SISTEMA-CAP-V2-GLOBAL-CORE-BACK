'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('job_queue', {
      id: {
        type: Sequelize.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      queue_name: {
        type: Sequelize.STRING(100),
        allowNull: false,
        comment: 'Nome da fila (ex: lead-distribution, notifications)',
      },
      job_type: {
        type: Sequelize.STRING(100),
        allowNull: false,
        comment: 'Tipo do job (ex: distribute-lead, send-email)',
      },
      payload: {
        type: Sequelize.JSON,
        allowNull: false,
        comment: 'Dados do job em JSON',
      },
      status: {
        type: Sequelize.ENUM('pending', 'processing', 'completed', 'failed', 'dead'),
        defaultValue: 'pending',
        allowNull: false,
      },
      priority: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: false,
        comment: 'Maior = mais prioritário',
      },
      attempts: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: false,
      },
      max_attempts: {
        type: Sequelize.INTEGER,
        defaultValue: 3,
        allowNull: false,
      },
      error_message: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      error_stack: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      started_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      completed_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      failed_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      scheduled_for: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Agendamento futuro (delayed jobs)',
      },
      timeout_ms: {
        type: Sequelize.INTEGER,
        defaultValue: 60000,
        comment: 'Timeout em milissegundos',
      },
      metadata: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Metadados adicionais (user_id, ip, etc)',
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });

    // Índices para performance
    await queryInterface.addIndex('job_queue', ['queue_name'], {
      name: 'idx_job_queue_queue_name',
    });

    await queryInterface.addIndex('job_queue', ['job_type'], {
      name: 'idx_job_queue_job_type',
    });

    await queryInterface.addIndex('job_queue', ['status'], {
      name: 'idx_job_queue_status',
    });

    await queryInterface.addIndex('job_queue', ['priority', 'created_at'], {
      name: 'idx_job_queue_priority_created',
    });

    await queryInterface.addIndex('job_queue', ['scheduled_for'], {
      name: 'idx_job_queue_scheduled',
    });

    await queryInterface.addIndex('job_queue', ['created_at'], {
      name: 'idx_job_queue_created',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('job_queue');
  }
};
