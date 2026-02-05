/**
 * Migration: Criar tabela de notificações
 *
 * Notificações para alertas de:
 * - Reuniões próximas
 * - Follow-ups pendentes
 * - Leads atribuídos
 * - Mudanças de status
 * - Atividades de clientes
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('notifications', {
      id: {
        type: Sequelize.BIGINT,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
        comment: 'Usuário que receberá a notificação',
      },
      type: {
        type: Sequelize.ENUM(
          'meeting_reminder',
          'followup_reminder',
          'meeting_alert',
          'followup_alert',
          'lead_assignment',
          'status_update',
          'client_activity',
          'general'
        ),
        allowNull: false,
        comment: 'Tipo de notificação',
      },
      priority: {
        type: Sequelize.ENUM('urgent', 'high', 'normal', 'low'),
        allowNull: false,
        defaultValue: 'normal',
        comment: 'Prioridade da notificação',
      },
      title: {
        type: Sequelize.STRING(255),
        allowNull: false,
        comment: 'Título da notificação',
      },
      message: {
        type: Sequelize.TEXT,
        allowNull: false,
        comment: 'Mensagem da notificação',
      },
      target_type: {
        type: Sequelize.STRING(50),
        allowNull: true,
        comment: 'Tipo do alvo (interaction, client, lead, etc)',
      },
      target_id: {
        type: Sequelize.BIGINT,
        allowNull: true,
        comment: 'ID do alvo (interaction_id, client_id, etc)',
      },
      metadata: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Dados adicionais (icon, color, link, etc)',
      },
      read: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Se foi lida',
      },
      read_at: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Quando foi lida',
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
    });

    // Índices para performance
    await queryInterface.addIndex('notifications', ['user_id'], {
      name: 'idx_notifications_user',
    });

    await queryInterface.addIndex('notifications', ['user_id', 'read'], {
      name: 'idx_notifications_user_read',
    });

    await queryInterface.addIndex('notifications', ['type'], {
      name: 'idx_notifications_type',
    });

    await queryInterface.addIndex('notifications', ['priority'], {
      name: 'idx_notifications_priority',
    });

    await queryInterface.addIndex('notifications', ['target_type', 'target_id'], {
      name: 'idx_notifications_target',
    });

    await queryInterface.addIndex('notifications', ['created_at'], {
      name: 'idx_notifications_created',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('notifications');
  },
};
