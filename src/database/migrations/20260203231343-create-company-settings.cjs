'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('company_settings', {
      id: {
        type: Sequelize.BIGINT,
        autoIncrement: true,
        primaryKey: true
      },

      // === DADOS BÁSICOS DA EMPRESA ===
      company_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
        comment: 'Razão social'
      },
      trading_name: {
        type: Sequelize.STRING(200),
        allowNull: true,
        comment: 'Nome fantasia'
      },

      // === DOCUMENTOS ===
      cnpj: {
        type: Sequelize.STRING(18),
        allowNull: false,
        unique: true,
        comment: 'CNPJ formatado: 00.000.000/0000-00'
      },
      state_registration: {
        type: Sequelize.STRING(20),
        allowNull: true,
        comment: 'Inscrição Estadual'
      },
      municipal_registration: {
        type: Sequelize.STRING(20),
        allowNull: true,
        comment: 'Inscrição Municipal'
      },

      // === ENDEREÇO COMPLETO ===
      address_zipcode: {
        type: Sequelize.STRING(10),
        allowNull: false,
        comment: 'CEP: 00000-000'
      },
      address_street: {
        type: Sequelize.STRING(200),
        allowNull: false
      },
      address_number: {
        type: Sequelize.STRING(20),
        allowNull: false
      },
      address_complement: {
        type: Sequelize.STRING(100),
        allowNull: true
      },
      address_neighborhood: {
        type: Sequelize.STRING(100),
        allowNull: false,
        comment: 'Bairro'
      },
      address_city: {
        type: Sequelize.STRING(100),
        allowNull: false,
        comment: 'Cidade'
      },
      address_state: {
        type: Sequelize.STRING(2),
        allowNull: false,
        comment: 'UF: SP, RJ, MG, etc'
      },
      address_country: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: 'Brasil'
      },

      // === CONTATOS ===
      phone: {
        type: Sequelize.STRING(20),
        allowNull: false,
        comment: 'Telefone principal'
      },
      phone_secondary: {
        type: Sequelize.STRING(20),
        allowNull: true,
        comment: 'Telefone secundário'
      },
      whatsapp: {
        type: Sequelize.STRING(20),
        allowNull: true,
        comment: 'WhatsApp comercial'
      },
      email: {
        type: Sequelize.STRING(150),
        allowNull: false,
        comment: 'Email principal'
      },
      email_financial: {
        type: Sequelize.STRING(150),
        allowNull: true,
        comment: 'Email financeiro'
      },
      email_support: {
        type: Sequelize.STRING(150),
        allowNull: true,
        comment: 'Email suporte'
      },
      website: {
        type: Sequelize.STRING(200),
        allowNull: true,
        comment: 'Site da empresa'
      },

      // === DADOS BANCÁRIOS ===
      bank_name: {
        type: Sequelize.STRING(100),
        allowNull: true
      },
      bank_code: {
        type: Sequelize.STRING(10),
        allowNull: true,
        comment: 'Código do banco (001, 237, etc)'
      },
      bank_agency: {
        type: Sequelize.STRING(20),
        allowNull: true,
        comment: 'Agência'
      },
      bank_account: {
        type: Sequelize.STRING(20),
        allowNull: true,
        comment: 'Conta corrente'
      },
      bank_account_digit: {
        type: Sequelize.STRING(2),
        allowNull: true,
        comment: 'Dígito verificador'
      },
      pix_key: {
        type: Sequelize.STRING(100),
        allowNull: true,
        comment: 'Chave PIX (CNPJ, email, telefone, aleatória)'
      },
      pix_key_type: {
        type: Sequelize.ENUM('cnpj', 'email', 'phone', 'random'),
        allowNull: true,
        comment: 'Tipo da chave PIX'
      },

      // === CONFIGURAÇÕES FISCAIS ===
      tax_regime: {
        type: Sequelize.ENUM('simples_nacional', 'lucro_presumido', 'lucro_real', 'mei'),
        allowNull: false,
        defaultValue: 'simples_nacional',
        comment: 'Regime tributário'
      },
      cnae_primary: {
        type: Sequelize.STRING(10),
        allowNull: true,
        comment: 'CNAE principal: 0000-0/00'
      },
      cnae_secondary: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'CNAEs secundários (array)'
      },

      // === IDENTIDADE VISUAL ===
      logo_url: {
        type: Sequelize.STRING(500),
        allowNull: true,
        comment: 'URL do logotipo (principal)'
      },
      logo_small_url: {
        type: Sequelize.STRING(500),
        allowNull: true,
        comment: 'URL do logotipo pequeno (favicon)'
      },
      primary_color: {
        type: Sequelize.STRING(7),
        allowNull: true,
        defaultValue: '#1e40af',
        comment: 'Cor primária (hex): #1e40af'
      },
      secondary_color: {
        type: Sequelize.STRING(7),
        allowNull: true,
        defaultValue: '#64748b',
        comment: 'Cor secundária (hex)'
      },

      // === CONFIGURAÇÕES DO SISTEMA ===
      timezone: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: 'America/Sao_Paulo',
        comment: 'Fuso horário'
      },
      date_format: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'DD/MM/YYYY',
        comment: 'Formato de data'
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: 'BRL',
        comment: 'Moeda: BRL, USD, EUR'
      },
      language: {
        type: Sequelize.STRING(5),
        allowNull: false,
        defaultValue: 'pt-BR',
        comment: 'Idioma padrão'
      },

      // === HORÁRIO DE FUNCIONAMENTO ===
      business_hours: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Horários por dia da semana: {monday: {open: "08:00", close: "18:00"}}'
      },

      // === REDES SOCIAIS ===
      social_facebook: {
        type: Sequelize.STRING(200),
        allowNull: true
      },
      social_instagram: {
        type: Sequelize.STRING(200),
        allowNull: true
      },
      social_linkedin: {
        type: Sequelize.STRING(200),
        allowNull: true
      },
      social_twitter: {
        type: Sequelize.STRING(200),
        allowNull: true
      },
      social_youtube: {
        type: Sequelize.STRING(200),
        allowNull: true
      },

      // === INFORMAÇÕES ADICIONAIS ===
      legal_representative: {
        type: Sequelize.STRING(150),
        allowNull: true,
        comment: 'Representante legal (sócio/diretor)'
      },
      legal_representative_cpf: {
        type: Sequelize.STRING(14),
        allowNull: true,
        comment: 'CPF do representante legal'
      },
      foundation_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
        comment: 'Data de fundação'
      },
      employee_count: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Número aproximado de funcionários'
      },

      // === TERMOS E POLÍTICAS ===
      terms_of_service_url: {
        type: Sequelize.STRING(500),
        allowNull: true
      },
      privacy_policy_url: {
        type: Sequelize.STRING(500),
        allowNull: true
      },

      // === STATUS ===
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Sistema ativo/inativo'
      },
      maintenance_mode: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Modo manutenção'
      },
      maintenance_message: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Mensagem durante manutenção'
      },

      // === METADATA ===
      custom_settings: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Configurações customizadas adicionais'
      },

      // === TIMESTAMPS ===
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true
      }
    });

    // Índices
    await queryInterface.addIndex('company_settings', ['cnpj'], {
      unique: true,
      name: 'company_settings_cnpj_unique'
    });

    await queryInterface.addIndex('company_settings', ['is_active'], {
      name: 'company_settings_is_active_index'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('company_settings');
  }
};
