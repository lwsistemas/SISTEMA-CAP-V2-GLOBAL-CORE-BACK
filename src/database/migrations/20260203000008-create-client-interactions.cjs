'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('client_interactions', {
      id: {
        type: Sequelize.BIGINT,
        autoIncrement: true,
        primaryKey: true
      },

      client_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: 'clients',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },

      agent_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },

      // Tipo de interação
      type: {
        type: Sequelize.ENUM(
          'call',
          'email',
          'whatsapp',
          'sms',
          'meeting',
          'visit',
          'video_call',
          'chat'
        ),
        allowNull: false
      },

      // Direção
      direction: {
        type: Sequelize.ENUM('inbound', 'outbound'),
        allowNull: false,
        comment: 'inbound = cliente ligou, outbound = agente ligou'
      },

      // Conteúdo
      subject: {
        type: Sequelize.STRING(200),
        allowNull: false
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },

      // Resultado
      outcome: {
        type: Sequelize.ENUM(
          'successful',
          'scheduled',
          'no_answer',
          'busy',
          'interested',
          'not_interested',
          'follow_up_needed',
          'voicemail',
          'wrong_number'
        ),
        allowNull: true
      },

      // Duração (em segundos)
      duration: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Duração em segundos'
      },

      // Agendamento
      scheduled_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      completed_at: {
        type: Sequelize.DATE,
        allowNull: true
      },

      // Anexos (JSON com URLs)
      attachments: {
        type: Sequelize.JSON,
        defaultValue: [],
        comment: 'Array de URLs de arquivos anexados'
      },

      // Sentimento da interação
      sentiment: {
        type: Sequelize.ENUM('positive', 'neutral', 'negative'),
        allowNull: true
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

    await queryInterface.addIndex('client_interactions', ['client_id']);
    await queryInterface.addIndex('client_interactions', ['agent_id']);
    await queryInterface.addIndex('client_interactions', ['type']);
    await queryInterface.addIndex('client_interactions', ['scheduled_at']);
    await queryInterface.addIndex('client_interactions', ['created_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('client_interactions');
  }
};
