'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Adicionar 'note' e 'other' ao ENUM de interaction_type
    await queryInterface.sequelize.query(`
      ALTER TABLE client_interactions
      MODIFY COLUMN interaction_type ENUM(
        'call',
        'email',
        'whatsapp',
        'sms',
        'meeting',
        'visit',
        'video_call',
        'chat',
        'note',
        'other'
      ) NOT NULL;
    `);

    // Adicionar valores faltantes no outcome ENUM
    await queryInterface.sequelize.query(`
      ALTER TABLE client_interactions
      MODIFY COLUMN outcome ENUM(
        'successful',
        'scheduled',
        'no_answer',
        'busy',
        'interested',
        'not_interested',
        'follow_up_needed',
        'voicemail',
        'wrong_number',
        'rejected',
        'callback_requested',
        'other'
      );
    `);
  },

  async down(queryInterface, Sequelize) {
    // Reverter para valores originais
    await queryInterface.sequelize.query(`
      ALTER TABLE client_interactions
      MODIFY COLUMN interaction_type ENUM(
        'call',
        'email',
        'whatsapp',
        'sms',
        'meeting',
        'visit',
        'video_call',
        'chat'
      ) NOT NULL;
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE client_interactions
      MODIFY COLUMN outcome ENUM(
        'successful',
        'scheduled',
        'no_answer',
        'busy',
        'interested',
        'not_interested',
        'follow_up_needed',
        'voicemail',
        'wrong_number'
      );
    `);
  }
};
