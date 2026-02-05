'use strict';

module.exports = {
  async up(queryInterface) {
    const roles = [
      {
        id: 1,
        name: 'Super Admin',
        slug: 'super-admin',
        description: 'Acesso total ao sistema',
        permissions: JSON.stringify(['*']),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 2,
        name: 'Admin',
        slug: 'admin',
        description: 'Administrador com acesso completo exceto configurações de sistema',
        permissions: JSON.stringify([
          'view_dashboard',
          'view_operations', 'view_teams', 'view_managers', 'view_agents',
          'view_clients', 'view_leads', 'view_prospects', 'view_discarded_clients', 'manage_client_routing',
          'view_funnel', 'view_client_journey',
          'view_interactions', 'view_schedule', 'view_tasks',
          'view_proposals', 'create_proposals',
          'view_contracts',
          'view_financial', 'view_transactions', 'view_invoices', 'view_financial_reports',
          'view_retention', 'view_churn', 'manage_winback', 'view_nps',
          'view_analytics',
          'view_settings', 'manage_brands', 'manage_platforms', 'manage_acquisition_settings', 'manage_whitelist', 'manage_integrations',
        ]),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 3,
        name: 'Manager',
        slug: 'manager',
        description: 'Gerente de equipe com acesso a operações e clientes',
        permissions: JSON.stringify([
          'view_dashboard',
          'view_operations', 'view_teams', 'view_agents',
          'view_clients', 'view_leads', 'view_prospects',
          'view_funnel', 'view_client_journey',
          'view_interactions', 'view_schedule', 'view_tasks',
          'view_proposals', 'create_proposals',
          'view_contracts',
          'view_retention', 'view_churn',
          'view_analytics',
        ]),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 4,
        name: 'Agent',
        slug: 'agent',
        description: 'Agente de atendimento',
        permissions: JSON.stringify([
          'view_dashboard',
          'view_clients', 'view_leads', 'view_prospects',
          'view_funnel',
          'view_interactions', 'view_schedule', 'view_tasks',
          'view_proposals', 'create_proposals',
        ]),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 5,
        name: 'Financial',
        slug: 'financial',
        description: 'Acesso ao módulo financeiro',
        permissions: JSON.stringify([
          'view_dashboard',
          'view_clients',
          'view_contracts',
          'view_financial', 'view_transactions', 'view_invoices', 'view_financial_reports',
        ]),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 6,
        name: 'Support',
        slug: 'support',
        description: 'Suporte técnico',
        permissions: JSON.stringify([
          'view_dashboard',
          'view_clients',
          'view_interactions', 'view_schedule', 'view_tasks',
          'view_support',
        ]),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ];

    // Insere os roles um por um para evitar problemas com bulkInsert
    for (const role of roles) {
      try {
        await queryInterface.bulkInsert('roles', [role]);
      } catch (error) {
        console.error(`Erro ao inserir role ${role.name}:`, error.message);
      }
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('roles', null, {});
  }
};
