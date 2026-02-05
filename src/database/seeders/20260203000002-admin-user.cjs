'use strict';

const bcrypt = require('bcryptjs');

module.exports = {
  async up(queryInterface) {
    // Criar usuário admin
    await queryInterface.bulkInsert('users', [
      {
        id: 1,
        full_name: 'Administrador do Sistema',
        social_name: 'Admin',
        gender: 'Outro',
        birth_date: '1990-01-01',
        cpf: '000.000.000-00',
        email: 'admin@sistema-cap.com',
        phone: '(00) 00000-0000',
        status: 'active',
        hired_at: new Date(),
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);

    // Criar autenticação do admin
    const passwordHash = await bcrypt.hash('Admin@123', 10);

    await queryInterface.bulkInsert('user_auth', [
      {
        id: 1,
        user_id: 1,
        password_hash: passwordHash,
        login_attempts: 0,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);

    // Atribuir role de Super Admin
    await queryInterface.bulkInsert('user_roles', [
      {
        id: 1,
        user_id: 1,
        role_id: 1, // Super Admin
        granted_at: new Date(),
        granted_by: 1, // Auto-concedido
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('user_roles', { user_id: 1 }, {});
    await queryInterface.bulkDelete('user_auth', { user_id: 1 }, {});
    await queryInterface.bulkDelete('users', { id: 1 }, {});
  }
};
