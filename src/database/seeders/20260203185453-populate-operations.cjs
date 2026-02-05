'use strict';

const bcrypt = require('bcryptjs');

module.exports = {
  async up(queryInterface) {
    const passwordHash = await bcrypt.hash('Demo@123', 10);
    const now = new Date();

    // ============================================
    // 1. CRIAR USUÁRIOS (Managers + Agentes)
    // ============================================

    // Managers já existem (id: 2 João, id: 3 Maria)
    // Vamos criar mais 1 manager e 7 agentes (total 10 users incluindo os 6 que já existem)

    const newUsers = [
      // Manager adicional
      {
        id: 7,
        full_name: 'Carlos Ferreira',
        social_name: 'Carlos',
        gender: 'Masculino',
        birth_date: '1987-09-15',
        cpf: '777.777.777-77',
        email: 'carlos.manager@demo.com',
        phone: '(11) 97777-7777',
        status: 'active',
        hired_at: now,
        created_at: now,
        updated_at: now,
      },
      // Agentes do Time SP
      {
        id: 8,
        full_name: 'Lucas Oliveira',
        social_name: 'Lucas',
        gender: 'Masculino',
        birth_date: '1995-03-20',
        cpf: '888.888.888-88',
        email: 'lucas.agent@demo.com',
        phone: '(11) 98888-8888',
        status: 'active',
        hired_at: now,
        created_at: now,
        updated_at: now,
      },
      {
        id: 9,
        full_name: 'Juliana Santos',
        social_name: 'Ju',
        gender: 'Feminino',
        birth_date: '1993-07-10',
        cpf: '999.999.999-99',
        email: 'juliana.agent@demo.com',
        phone: '(11) 99999-9999',
        status: 'active',
        hired_at: now,
        created_at: now,
        updated_at: now,
      },
      {
        id: 10,
        full_name: 'Rafael Lima',
        social_name: 'Rafa',
        gender: 'Masculino',
        birth_date: '1996-11-05',
        cpf: '101.010.101-01',
        email: 'rafael.agent@demo.com',
        phone: '(11) 91010-1010',
        status: 'active',
        hired_at: now,
        created_at: now,
        updated_at: now,
      },
      // Agentes do Time RJ
      {
        id: 11,
        full_name: 'Fernanda Costa',
        social_name: 'Fê',
        gender: 'Feminino',
        birth_date: '1994-05-25',
        cpf: '111.222.333-44',
        email: 'fernanda.agent@demo.com',
        phone: '(21) 91111-2222',
        status: 'active',
        hired_at: now,
        created_at: now,
        updated_at: now,
      },
      {
        id: 12,
        full_name: 'Bruno Silva',
        social_name: 'Bruno',
        gender: 'Masculino',
        birth_date: '1992-08-30',
        cpf: '222.333.444-55',
        email: 'bruno.agent@demo.com',
        phone: '(21) 92222-3333',
        status: 'active',
        hired_at: now,
        created_at: now,
        updated_at: now,
      },
      // Agentes do Time Retenção
      {
        id: 13,
        full_name: 'Patrícia Alves',
        social_name: 'Pati',
        gender: 'Feminino',
        birth_date: '1991-12-18',
        cpf: '333.444.555-66',
        email: 'patricia.agent@demo.com',
        phone: '(11) 93333-4444',
        status: 'active',
        hired_at: now,
        created_at: now,
        updated_at: now,
      },
      {
        id: 14,
        full_name: 'Thiago Rocha',
        social_name: 'Thiago',
        gender: 'Masculino',
        birth_date: '1990-04-22',
        cpf: '444.555.666-77',
        email: 'thiago.agent@demo.com',
        phone: '(11) 94444-5555',
        status: 'active',
        hired_at: now,
        created_at: now,
        updated_at: now,
      },
    ];

    for (const user of newUsers) {
      await queryInterface.bulkInsert('users', [user]);
    }

    // ============================================
    // 2. CRIAR AUTENTICAÇÕES
    // ============================================
    const userAuths = [
      { id: 7, user_id: 7, password_hash: passwordHash, login_attempts: 0, created_at: now, updated_at: now },
      { id: 8, user_id: 8, password_hash: passwordHash, login_attempts: 0, created_at: now, updated_at: now },
      { id: 9, user_id: 9, password_hash: passwordHash, login_attempts: 0, created_at: now, updated_at: now },
      { id: 10, user_id: 10, password_hash: passwordHash, login_attempts: 0, created_at: now, updated_at: now },
      { id: 11, user_id: 11, password_hash: passwordHash, login_attempts: 0, created_at: now, updated_at: now },
      { id: 12, user_id: 12, password_hash: passwordHash, login_attempts: 0, created_at: now, updated_at: now },
      { id: 13, user_id: 13, password_hash: passwordHash, login_attempts: 0, created_at: now, updated_at: now },
      { id: 14, user_id: 14, password_hash: passwordHash, login_attempts: 0, created_at: now, updated_at: now },
    ];

    for (const auth of userAuths) {
      await queryInterface.bulkInsert('user_auth', [auth]);
    }

    // ============================================
    // 3. ATRIBUIR ROLES
    // ============================================
    const userRoles = [
      { id: 7, user_id: 7, role_id: 3, granted_at: now, granted_by: 1, created_at: now, updated_at: now }, // Carlos → Manager
      { id: 8, user_id: 8, role_id: 4, granted_at: now, granted_by: 1, created_at: now, updated_at: now }, // Lucas → Agent
      { id: 9, user_id: 9, role_id: 4, granted_at: now, granted_by: 1, created_at: now, updated_at: now }, // Juliana → Agent
      { id: 10, user_id: 10, role_id: 4, granted_at: now, granted_by: 1, created_at: now, updated_at: now }, // Rafael → Agent
      { id: 11, user_id: 11, role_id: 4, granted_at: now, granted_by: 1, created_at: now, updated_at: now }, // Fernanda → Agent
      { id: 12, user_id: 12, role_id: 4, granted_at: now, granted_by: 1, created_at: now, updated_at: now }, // Bruno → Agent
      { id: 13, user_id: 13, role_id: 4, granted_at: now, granted_by: 1, created_at: now, updated_at: now }, // Patrícia → Agent
      { id: 14, user_id: 14, role_id: 4, granted_at: now, granted_by: 1, created_at: now, updated_at: now }, // Thiago → Agent
    ];

    for (const userRole of userRoles) {
      await queryInterface.bulkInsert('user_roles', [userRole]);
    }

    // ============================================
    // 4. CRIAR TIMES
    // ============================================
    const teams = [
      {
        id: 2,
        name: 'Time Vendas RJ',
        description: 'Equipe responsável pela região do Rio de Janeiro',
        manager_id: 3, // Maria Santos
        status: 'active',
        target_monthly: 80000.00,
        metadata: JSON.stringify({ region: 'RJ', office: 'Centro' }),
        created_at: now,
        updated_at: now,
      },
      {
        id: 3,
        name: 'Time Retenção',
        description: 'Equipe especializada em retenção e combate ao churn',
        manager_id: 7, // Carlos Ferreira
        status: 'active',
        target_monthly: 60000.00,
        metadata: JSON.stringify({ specialty: 'retention', kpi: 'churn_reduction' }),
        created_at: now,
        updated_at: now,
      },
    ];

    for (const team of teams) {
      await queryInterface.bulkInsert('teams', [team]);
    }

    // ============================================
    // 5. CRIAR AGENT_PROFILES E VINCULAR AOS TIMES
    // ============================================
    const agentProfiles = [
      // Time SP (id: 1, manager João - id: 2)
      { id: 1, user_id: 8, team_id: 1, agent_code: 'AG001', department: 'Vendas', position: 'Agente Pleno', hire_date: now, status: 'active', commission_rate: 5.00, metadata: JSON.stringify({}), created_at: now, updated_at: now },
      { id: 2, user_id: 9, team_id: 1, agent_code: 'AG002', department: 'Vendas', position: 'Agente Junior', hire_date: now, status: 'active', commission_rate: 3.50, metadata: JSON.stringify({}), created_at: now, updated_at: now },
      { id: 3, user_id: 10, team_id: 1, agent_code: 'AG003', department: 'Vendas', position: 'Agente Senior', hire_date: now, status: 'active', commission_rate: 7.00, metadata: JSON.stringify({}), created_at: now, updated_at: now },

      // Time RJ (id: 2, manager Maria - id: 3)
      { id: 4, user_id: 11, team_id: 2, agent_code: 'AG004', department: 'Vendas', position: 'Agente Pleno', hire_date: now, status: 'active', commission_rate: 5.00, metadata: JSON.stringify({}), created_at: now, updated_at: now },
      { id: 5, user_id: 12, team_id: 2, agent_code: 'AG005', department: 'Vendas', position: 'Agente Junior', hire_date: now, status: 'active', commission_rate: 3.50, metadata: JSON.stringify({}), created_at: now, updated_at: now },

      // Time Retenção (id: 3, manager Carlos - id: 7)
      { id: 6, user_id: 13, team_id: 3, agent_code: 'AG006', department: 'Retenção', position: 'Especialista em Churn', hire_date: now, status: 'active', commission_rate: 6.00, metadata: JSON.stringify({}), created_at: now, updated_at: now },
      { id: 7, user_id: 14, team_id: 3, agent_code: 'AG007', department: 'Retenção', position: 'Analista de Retenção', hire_date: now, status: 'active', commission_rate: 5.50, metadata: JSON.stringify({}), created_at: now, updated_at: now },
    ];

    for (const profile of agentProfiles) {
      await queryInterface.bulkInsert('agent_profiles', [profile]);
    }

    // ============================================
    // 6. CRIAR CLIENTES DISTRIBUÍDOS ENTRE AGENTES
    // ============================================
    const clients = [
      // Clientes do Time SP (15 clientes - 5 por agente)
      // Agente Lucas (id: 8)
      { full_name: 'Roberto Martins', cpf: '100.100.100-10', email: 'roberto.m@email.com', phone: '(11) 91001-0010', status: 'lead', source: 'google', segment: 'standard', assigned_to: 8, first_contact_at: now, created_at: now, updated_at: now },
      { full_name: 'Camila Rodrigues', cpf: '100.100.100-11', email: 'camila.r@email.com', phone: '(11) 91001-0011', status: 'prospect', source: 'facebook', segment: 'premium', assigned_to: 8, first_contact_at: now, qualified_at: now, created_at: now, updated_at: now },
      { full_name: 'Eduardo Mendes', cpf: '100.100.100-12', email: 'eduardo.m@email.com', phone: '(11) 91001-0012', status: 'active', source: 'indication', segment: 'premium', lifetime_value: 15000, assigned_to: 8, first_contact_at: now, converted_at: now, created_at: now, updated_at: now },
      { full_name: 'Mariana Silva', cpf: '100.100.100-13', email: 'mariana.s@email.com', phone: '(11) 91001-0013', status: 'negotiation', source: 'organic', segment: 'standard', assigned_to: 8, first_contact_at: now, created_at: now, updated_at: now },
      { full_name: 'Paulo Santos', cpf: '100.100.100-14', email: 'paulo.s@email.com', phone: '(11) 91001-0014', status: 'customer', source: 'google', segment: 'basic', lifetime_value: 5000, assigned_to: 8, first_contact_at: now, converted_at: now, created_at: now, updated_at: now },

      // Agente Juliana (id: 9)
      { full_name: 'Amanda Costa', cpf: '100.100.100-20', email: 'amanda.c@email.com', phone: '(11) 91001-0020', status: 'lead', source: 'facebook', segment: 'standard', assigned_to: 9, first_contact_at: now, created_at: now, updated_at: now },
      { full_name: 'Ricardo Alves', cpf: '100.100.100-21', email: 'ricardo.a@email.com', phone: '(11) 91001-0021', status: 'prospect', source: 'google', segment: 'premium', assigned_to: 9, first_contact_at: now, qualified_at: now, created_at: now, updated_at: now },
      { full_name: 'Beatriz Lima', cpf: '100.100.100-22', email: 'beatriz.l@email.com', phone: '(11) 91001-0022', status: 'active', source: 'indication', segment: 'premium', lifetime_value: 22000, assigned_to: 9, first_contact_at: now, converted_at: now, created_at: now, updated_at: now },
      { full_name: 'Gustavo Pereira', cpf: '100.100.100-23', email: 'gustavo.p@email.com', phone: '(11) 91001-0023', status: 'lead', source: 'organic', segment: 'basic', assigned_to: 9, first_contact_at: now, created_at: now, updated_at: now },
      { full_name: 'Larissa Fernandes', cpf: '100.100.100-24', email: 'larissa.f@email.com', phone: '(11) 91001-0024', status: 'customer', source: 'facebook', segment: 'standard', lifetime_value: 8000, assigned_to: 9, first_contact_at: now, converted_at: now, created_at: now, updated_at: now },

      // Agente Rafael (id: 10)
      { full_name: 'Rodrigo Souza', cpf: '100.100.100-30', email: 'rodrigo.s@email.com', phone: '(11) 91001-0030', status: 'prospect', source: 'google', segment: 'premium', assigned_to: 10, first_contact_at: now, qualified_at: now, created_at: now, updated_at: now },
      { full_name: 'Gabriela Nunes', cpf: '100.100.100-31', email: 'gabriela.n@email.com', phone: '(11) 91001-0031', status: 'active', source: 'indication', segment: 'premium', lifetime_value: 35000, assigned_to: 10, first_contact_at: now, converted_at: now, created_at: now, updated_at: now },
      { full_name: 'Felipe Cardoso', cpf: '100.100.100-32', email: 'felipe.c@email.com', phone: '(11) 91001-0032', status: 'negotiation', source: 'facebook', segment: 'standard', assigned_to: 10, first_contact_at: now, created_at: now, updated_at: now },
      { full_name: 'Vanessa Ribeiro', cpf: '100.100.100-33', email: 'vanessa.r@email.com', phone: '(11) 91001-0033', status: 'active', source: 'google', segment: 'premium', lifetime_value: 28000, assigned_to: 10, first_contact_at: now, converted_at: now, created_at: now, updated_at: now },
      { full_name: 'Diego Barros', cpf: '100.100.100-34', email: 'diego.b@email.com', phone: '(11) 91001-0034', status: 'customer', source: 'organic', segment: 'standard', lifetime_value: 12000, assigned_to: 10, first_contact_at: now, converted_at: now, created_at: now, updated_at: now },

      // Clientes do Time RJ (10 clientes - 5 por agente)
      // Agente Fernanda (id: 11)
      { full_name: 'Leonardo Teixeira', cpf: '200.200.200-10', email: 'leonardo.t@email.com', phone: '(21) 92001-0010', status: 'lead', source: 'google', segment: 'standard', assigned_to: 11, first_contact_at: now, created_at: now, updated_at: now },
      { full_name: 'Isabela Moraes', cpf: '200.200.200-11', email: 'isabela.m@email.com', phone: '(21) 92001-0011', status: 'prospect', source: 'facebook', segment: 'premium', assigned_to: 11, first_contact_at: now, qualified_at: now, created_at: now, updated_at: now },
      { full_name: 'Marcelo Castro', cpf: '200.200.200-12', email: 'marcelo.c@email.com', phone: '(21) 92001-0012', status: 'active', source: 'indication', segment: 'premium', lifetime_value: 18000, assigned_to: 11, first_contact_at: now, converted_at: now, created_at: now, updated_at: now },
      { full_name: 'Tatiana Gomes', cpf: '200.200.200-13', email: 'tatiana.g@email.com', phone: '(21) 92001-0013', status: 'negotiation', source: 'organic', segment: 'standard', assigned_to: 11, first_contact_at: now, created_at: now, updated_at: now },
      { full_name: 'André Vieira', cpf: '200.200.200-14', email: 'andre.v@email.com', phone: '(21) 92001-0014', status: 'customer', source: 'google', segment: 'basic', lifetime_value: 6000, assigned_to: 11, first_contact_at: now, converted_at: now, created_at: now, updated_at: now },

      // Agente Bruno (id: 12)
      { full_name: 'Priscila Azevedo', cpf: '200.200.200-20', email: 'priscila.a@email.com', phone: '(21) 92001-0020', status: 'lead', source: 'facebook', segment: 'standard', assigned_to: 12, first_contact_at: now, created_at: now, updated_at: now },
      { full_name: 'Henrique Dias', cpf: '200.200.200-21', email: 'henrique.d@email.com', phone: '(21) 92001-0021', status: 'prospect', source: 'google', segment: 'premium', assigned_to: 12, first_contact_at: now, qualified_at: now, created_at: now, updated_at: now },
      { full_name: 'Daniela Freitas', cpf: '200.200.200-22', email: 'daniela.f@email.com', phone: '(21) 92001-0022', status: 'active', source: 'indication', segment: 'premium', lifetime_value: 25000, assigned_to: 12, first_contact_at: now, converted_at: now, created_at: now, updated_at: now },
      { full_name: 'Vinicius Correia', cpf: '200.200.200-23', email: 'vinicius.c@email.com', phone: '(21) 92001-0023', status: 'lead', source: 'organic', segment: 'basic', assigned_to: 12, first_contact_at: now, created_at: now, updated_at: now },
      { full_name: 'Renata Batista', cpf: '200.200.200-24', email: 'renata.b@email.com', phone: '(21) 92001-0024', status: 'customer', source: 'facebook', segment: 'standard', lifetime_value: 9000, assigned_to: 12, first_contact_at: now, converted_at: now, created_at: now, updated_at: now },

      // Clientes do Time Retenção (8 clientes - 4 por agente)
      // Agente Patrícia (id: 13)
      { full_name: 'Fábio Cunha', cpf: '300.300.300-10', email: 'fabio.c@email.com', phone: '(11) 93001-0010', status: 'at_risk', source: 'google', segment: 'premium', lifetime_value: 32000, churn_risk_score: 0.75, assigned_to: 13, first_contact_at: now, converted_at: now, created_at: now, updated_at: now },
      { full_name: 'Aline Monteiro', cpf: '300.300.300-11', email: 'aline.m@email.com', phone: '(11) 93001-0011', status: 'at_risk', source: 'indication', segment: 'premium', lifetime_value: 28000, churn_risk_score: 0.65, assigned_to: 13, first_contact_at: now, converted_at: now, created_at: now, updated_at: now },
      { full_name: 'Sérgio Pinto', cpf: '300.300.300-12', email: 'sergio.p@email.com', phone: '(11) 93001-0012', status: 'churned', source: 'facebook', segment: 'standard', lifetime_value: 15000, churn_risk_score: 1.00, assigned_to: 13, first_contact_at: now, converted_at: now, churned_at: now, created_at: now, updated_at: now },
      { full_name: 'Monica Ramos', cpf: '300.300.300-13', email: 'monica.r@email.com', phone: '(11) 93001-0013', status: 'win_back', source: 'organic', segment: 'premium', lifetime_value: 22000, churn_risk_score: 0.80, assigned_to: 13, first_contact_at: now, converted_at: now, churned_at: now, created_at: now, updated_at: now },

      // Agente Thiago (id: 14)
      { full_name: 'Alexandre Braga', cpf: '300.300.300-20', email: 'alexandre.b@email.com', phone: '(11) 93001-0020', status: 'at_risk', source: 'google', segment: 'premium', lifetime_value: 38000, churn_risk_score: 0.70, assigned_to: 14, first_contact_at: now, converted_at: now, created_at: now, updated_at: now },
      { full_name: 'Cristina Lopes', cpf: '300.300.300-21', email: 'cristina.l@email.com', phone: '(11) 93001-0021', status: 'at_risk', source: 'indication', segment: 'standard', lifetime_value: 18000, churn_risk_score: 0.60, assigned_to: 14, first_contact_at: now, converted_at: now, created_at: now, updated_at: now },
      { full_name: 'Márcio Tavares', cpf: '300.300.300-22', email: 'marcio.t@email.com', phone: '(11) 93001-0022', status: 'reactivated', source: 'facebook', segment: 'premium', lifetime_value: 25000, churn_risk_score: 0.30, assigned_to: 14, first_contact_at: now, converted_at: now, created_at: now, updated_at: now },
      { full_name: 'Sandra Moura', cpf: '300.300.300-23', email: 'sandra.m@email.com', phone: '(11) 93001-0023', status: 'win_back', source: 'organic', segment: 'standard', lifetime_value: 12000, churn_risk_score: 0.85, assigned_to: 14, first_contact_at: now, converted_at: now, churned_at: now, created_at: now, updated_at: now },
    ];

    for (const client of clients) {
      await queryInterface.bulkInsert('clients', [client]);
    }

    console.log('✅ Dados de operações criados com sucesso!');
    console.log('📊 Resumo:');
    console.log('   - 3 Times criados');
    console.log('   - 7 Agentes distribuídos nos times');
    console.log('   - 33 Clientes distribuídos entre os agentes');
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('clients', { cpf: { [require('sequelize').Op.like]: '%00.%00.%00-%' } }, {});
    await queryInterface.bulkDelete('agent_profiles', { agent_code: { [require('sequelize').Op.like]: 'AG0%' } }, {});
    await queryInterface.bulkDelete('teams', { id: [2, 3] }, {});
    await queryInterface.bulkDelete('user_roles', { user_id: [7, 8, 9, 10, 11, 12, 13, 14] }, {});
    await queryInterface.bulkDelete('user_auth', { user_id: [7, 8, 9, 10, 11, 12, 13, 14] }, {});
    await queryInterface.bulkDelete('users', { id: [7, 8, 9, 10, 11, 12, 13, 14] }, {});
  }
};
