'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.bulkInsert('company_settings', [
      {
        // === DADOS BÁSICOS ===
        company_name: 'Sistema CAP - Cobrança e Análise de Pagamentos LTDA',
        trading_name: 'CAP Cobranças',

        // === DOCUMENTOS ===
        cnpj: '00.000.000/0000-00',
        state_registration: 'ISENTO',
        municipal_registration: null,

        // === ENDEREÇO ===
        address_zipcode: '01310-100',
        address_street: 'Avenida Paulista',
        address_number: '1000',
        address_complement: 'Conjunto 01',
        address_neighborhood: 'Bela Vista',
        address_city: 'São Paulo',
        address_state: 'SP',
        address_country: 'Brasil',

        // === CONTATOS ===
        phone: '(11) 3000-0000',
        phone_secondary: '(11) 3000-0001',
        whatsapp: '(11) 99999-0000',
        email: 'contato@sistemacap.com.br',
        email_financial: 'financeiro@sistemacap.com.br',
        email_support: 'suporte@sistemacap.com.br',
        website: 'https://sistemacap.com.br',

        // === DADOS BANCÁRIOS ===
        bank_name: 'Banco do Brasil',
        bank_code: '001',
        bank_agency: '1234-5',
        bank_account: '12345678',
        bank_account_digit: '9',
        pix_key: '00.000.000/0000-00',
        pix_key_type: 'cnpj',

        // === CONFIGURAÇÕES FISCAIS ===
        tax_regime: 'simples_nacional',
        cnae_primary: '6311-9/00',
        cnae_secondary: JSON.stringify(['8211-3/00', '8299-7/99']),

        // === IDENTIDADE VISUAL ===
        logo_url: 'https://via.placeholder.com/200x80?text=CAP+Logo',
        logo_small_url: 'https://via.placeholder.com/32x32?text=C',
        primary_color: '#1e40af',
        secondary_color: '#64748b',

        // === CONFIGURAÇÕES DO SISTEMA ===
        timezone: 'America/Sao_Paulo',
        date_format: 'DD/MM/YYYY',
        currency: 'BRL',
        language: 'pt-BR',

        // === HORÁRIO DE FUNCIONAMENTO ===
        business_hours: JSON.stringify({
          monday: { open: '08:00', close: '18:00', closed: false },
          tuesday: { open: '08:00', close: '18:00', closed: false },
          wednesday: { open: '08:00', close: '18:00', closed: false },
          thursday: { open: '08:00', close: '18:00', closed: false },
          friday: { open: '08:00', close: '18:00', closed: false },
          saturday: { open: '08:00', close: '12:00', closed: false },
          sunday: { open: null, close: null, closed: true }
        }),

        // === REDES SOCIAIS ===
        social_facebook: 'https://facebook.com/sistemacap',
        social_instagram: 'https://instagram.com/sistemacap',
        social_linkedin: 'https://linkedin.com/company/sistemacap',
        social_twitter: null,
        social_youtube: null,

        // === INFORMAÇÕES ADICIONAIS ===
        legal_representative: 'João Silva Santos',
        legal_representative_cpf: '123.456.789-00',
        foundation_date: '2020-01-15',
        employee_count: 25,

        // === TERMOS E POLÍTICAS ===
        terms_of_service_url: 'https://sistemacap.com.br/termos',
        privacy_policy_url: 'https://sistemacap.com.br/privacidade',

        // === STATUS ===
        is_active: true,
        maintenance_mode: false,
        maintenance_message: null,

        // === METADATA ===
        custom_settings: JSON.stringify({
          max_file_upload_size_mb: 10,
          enable_whatsapp_notifications: true,
          enable_email_notifications: true,
          enable_sms_notifications: false,
          default_commission_rate: 2.5,
          contract_auto_renewal: true
        }),

        // === TIMESTAMPS ===
        created_at: new Date(),
        updated_at: new Date(),
        deleted_at: null
      }
    ], {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('company_settings', null, {});
  }
};
