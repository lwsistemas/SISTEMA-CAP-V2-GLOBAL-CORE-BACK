'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('interactions', {
      id: {
        type: Sequelize.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      client_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: 'clients',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      user_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        comment: 'Usuário que registrou a interação',
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      type: {
        type: Sequelize.ENUM('call', 'email', 'whatsapp', 'meeting', 'note', 'status_change', 'system'),
        allowNull: false,
        comment: 'Tipo de interação',
      },
      direction: {
        type: Sequelize.ENUM('inbound', 'outbound'),
        allowNull: true,
        comment: 'Direção da interação (entrada/saída) - aplicável para call, email, whatsapp',
      },
      subject: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Assunto/Título da interação',
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false,
        comment: 'Descrição detalhada da interação',
      },
      outcome: {
        type: Sequelize.ENUM('positive', 'negative', 'neutral', 'no_answer', 'scheduled'),
        allowNull: true,
        comment: 'Resultado da interação',
      },
      duration_minutes: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Duração em minutos (para calls e meetings)',
      },
      scheduled_at: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Data/hora agendada (para meetings futuros)',
      },
      completed_at: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Data/hora de conclusão (para tarefas)',
      },
      next_followup_at: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Próximo follow-up agendado',
      },
      old_status: {
        type: Sequelize.STRING(50),
        allowNull: true,
        comment: 'Status anterior (para status_change)',
      },
      new_status: {
        type: Sequelize.STRING(50),
        allowNull: true,
        comment: 'Novo status (para status_change)',
      },
      metadata: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Dados adicionais (anexos, links, etc)',
      },
      is_private: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
        comment: 'Nota privada apenas para o agente',
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    });

    // Índices para performance
    await queryInterface.addIndex('interactions', ['client_id'], {
      name: 'idx_interactions_client_id',
    });

    await queryInterface.addIndex('interactions', ['user_id'], {
      name: 'idx_interactions_user_id',
    });

    await queryInterface.addIndex('interactions', ['type'], {
      name: 'idx_interactions_type',
    });

    await queryInterface.addIndex('interactions', ['next_followup_at'], {
      name: 'idx_interactions_next_followup',
    });

    await queryInterface.addIndex('interactions', ['scheduled_at'], {
      name: 'idx_interactions_scheduled',
    });

    await queryInterface.addIndex('interactions', ['created_at'], {
      name: 'idx_interactions_created_at',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('interactions');
  },
};
