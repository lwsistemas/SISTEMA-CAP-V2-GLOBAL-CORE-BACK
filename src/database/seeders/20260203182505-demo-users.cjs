'use strict';

const bcrypt = require('bcryptjs');

module.exports = {
  async up(queryInterface) {
    const passwordHash = await bcrypt.hash('Demo@123', 10);

    // Inserir usuários
    const users = [
      {
        id: 2,
        full_name: 'João Silva',
        social_name: 'João',
        gender: 'Masculino',
        birth_date: '1985-05-15',
        cpf: '111.111.111-11',
        email: 'admin@demo.com',
        phone: '(11) 91111-1111',
        status: 'active',
        hired_at: new Date(),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 3,
        full_name: 'Maria Santos',
        social_name: 'Maria',
        gender: 'Feminino',
        birth_date: '1990-08-20',
        cpf: '222.222.222-22',
        email: 'manager@demo.com',
        phone: '(11) 92222-2222',
        status: 'active',
        hired_at: new Date(),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 4,
        full_name: 'Pedro Costa',
        social_name: 'Pedro',
        gender: 'Masculino',
        birth_date: '1995-03-10',
        cpf: '333.333.333-33',
        email: 'agent@demo.com',
        phone: '(11) 93333-3333',
        status: 'active',
        hired_at: new Date(),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 5,
        full_name: 'Ana Oliveira',
        social_name: 'Ana',
        gender: 'Feminino',
        birth_date: '1988-11-25',
        cpf: '444.444.444-44',
        email: 'financial@demo.com',
        phone: '(11) 94444-4444',
        status: 'active',
        hired_at: new Date(),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 6,
        full_name: 'Carlos Ferreira',
        social_name: 'Carlos',
        gender: 'Masculino',
        birth_date: '1992-07-08',
        cpf: '555.555.555-55',
        email: 'support@demo.com',
        phone: '(11) 95555-5555',
        status: 'active',
        hired_at: new Date(),
        created_at: new Date(),
        updated_at: new Date(),
      },
    ];

    for (const user of users) {
      await queryInterface.bulkInsert('users', [user]);
    }

    // Inserir autenticações
    const userAuths = [
      { id: 2, user_id: 2, password_hash: passwordHash, login_attempts: 0, created_at: new Date(), updated_at: new Date() },
      { id: 3, user_id: 3, password_hash: passwordHash, login_attempts: 0, created_at: new Date(), updated_at: new Date() },
      { id: 4, user_id: 4, password_hash: passwordHash, login_attempts: 0, created_at: new Date(), updated_at: new Date() },
      { id: 5, user_id: 5, password_hash: passwordHash, login_attempts: 0, created_at: new Date(), updated_at: new Date() },
      { id: 6, user_id: 6, password_hash: passwordHash, login_attempts: 0, created_at: new Date(), updated_at: new Date() },
    ];

    for (const auth of userAuths) {
      await queryInterface.bulkInsert('user_auth', [auth]);
    }

    // Atribuir roles
    const userRoles = [
      { id: 2, user_id: 2, role_id: 2, granted_at: new Date(), granted_by: 1, created_at: new Date(), updated_at: new Date() }, // Admin
      { id: 3, user_id: 3, role_id: 3, granted_at: new Date(), granted_by: 1, created_at: new Date(), updated_at: new Date() }, // Manager
      { id: 4, user_id: 4, role_id: 4, granted_at: new Date(), granted_by: 1, created_at: new Date(), updated_at: new Date() }, // Agent
      { id: 5, user_id: 5, role_id: 5, granted_at: new Date(), granted_by: 1, created_at: new Date(), updated_at: new Date() }, // Financial
      { id: 6, user_id: 6, role_id: 6, granted_at: new Date(), granted_by: 1, created_at: new Date(), updated_at: new Date() }, // Support
    ];

    for (const userRole of userRoles) {
      await queryInterface.bulkInsert('user_roles', [userRole]);
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('user_roles', { user_id: [2, 3, 4, 5, 6] }, {});
    await queryInterface.bulkDelete('user_auth', { user_id: [2, 3, 4, 5, 6] }, {});
    await queryInterface.bulkDelete('users', { id: [2, 3, 4, 5, 6] }, {});
  }
};
