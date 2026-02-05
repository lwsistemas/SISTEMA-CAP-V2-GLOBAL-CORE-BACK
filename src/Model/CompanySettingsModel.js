import { DataTypes, Model } from 'sequelize';

export default class CompanySettings extends Model {
  static init(sequelize) {
    super.init(
      {
        id: {
          type: DataTypes.BIGINT,
          autoIncrement: true,
          primaryKey: true,
        },

        // === DADOS BÁSICOS ===
        company_name: {
          type: DataTypes.STRING(200),
          allowNull: false,
        },
        trading_name: {
          type: DataTypes.STRING(200),
          allowNull: true,
        },

        // === DOCUMENTOS ===
        cnpj: {
          type: DataTypes.STRING(18),
          allowNull: false,
          unique: true,
        },
        state_registration: {
          type: DataTypes.STRING(20),
          allowNull: true,
        },
        municipal_registration: {
          type: DataTypes.STRING(20),
          allowNull: true,
        },

        // === ENDEREÇO ===
        address_zipcode: {
          type: DataTypes.STRING(10),
          allowNull: false,
        },
        address_street: {
          type: DataTypes.STRING(200),
          allowNull: false,
        },
        address_number: {
          type: DataTypes.STRING(20),
          allowNull: false,
        },
        address_complement: {
          type: DataTypes.STRING(100),
          allowNull: true,
        },
        address_neighborhood: {
          type: DataTypes.STRING(100),
          allowNull: false,
        },
        address_city: {
          type: DataTypes.STRING(100),
          allowNull: false,
        },
        address_state: {
          type: DataTypes.STRING(2),
          allowNull: false,
        },
        address_country: {
          type: DataTypes.STRING(50),
          allowNull: false,
          defaultValue: 'Brasil',
        },

        // === CONTATOS ===
        phone: {
          type: DataTypes.STRING(20),
          allowNull: false,
        },
        phone_secondary: {
          type: DataTypes.STRING(20),
          allowNull: true,
        },
        whatsapp: {
          type: DataTypes.STRING(20),
          allowNull: true,
        },
        email: {
          type: DataTypes.STRING(150),
          allowNull: false,
        },
        email_financial: {
          type: DataTypes.STRING(150),
          allowNull: true,
        },
        email_support: {
          type: DataTypes.STRING(150),
          allowNull: true,
        },
        website: {
          type: DataTypes.STRING(200),
          allowNull: true,
        },

        // === DADOS BANCÁRIOS ===
        bank_name: {
          type: DataTypes.STRING(100),
          allowNull: true,
        },
        bank_code: {
          type: DataTypes.STRING(10),
          allowNull: true,
        },
        bank_agency: {
          type: DataTypes.STRING(20),
          allowNull: true,
        },
        bank_account: {
          type: DataTypes.STRING(20),
          allowNull: true,
        },
        bank_account_digit: {
          type: DataTypes.STRING(2),
          allowNull: true,
        },
        pix_key: {
          type: DataTypes.STRING(100),
          allowNull: true,
        },
        pix_key_type: {
          type: DataTypes.ENUM('cnpj', 'email', 'phone', 'random'),
          allowNull: true,
        },

        // === CONFIGURAÇÕES FISCAIS ===
        tax_regime: {
          type: DataTypes.ENUM('simples_nacional', 'lucro_presumido', 'lucro_real', 'mei'),
          allowNull: false,
          defaultValue: 'simples_nacional',
        },
        cnae_primary: {
          type: DataTypes.STRING(10),
          allowNull: true,
        },
        cnae_secondary: {
          type: DataTypes.JSON,
          allowNull: true,
        },

        // === IDENTIDADE VISUAL ===
        logo_url: {
          type: DataTypes.STRING(500),
          allowNull: true,
        },
        logo_small_url: {
          type: DataTypes.STRING(500),
          allowNull: true,
        },
        primary_color: {
          type: DataTypes.STRING(7),
          allowNull: true,
          defaultValue: '#1e40af',
        },
        secondary_color: {
          type: DataTypes.STRING(7),
          allowNull: true,
          defaultValue: '#64748b',
        },

        // === CONFIGURAÇÕES DO SISTEMA ===
        timezone: {
          type: DataTypes.STRING(50),
          allowNull: false,
          defaultValue: 'America/Sao_Paulo',
        },
        date_format: {
          type: DataTypes.STRING(20),
          allowNull: false,
          defaultValue: 'DD/MM/YYYY',
        },
        currency: {
          type: DataTypes.STRING(3),
          allowNull: false,
          defaultValue: 'BRL',
        },
        language: {
          type: DataTypes.STRING(5),
          allowNull: false,
          defaultValue: 'pt-BR',
        },

        // === HORÁRIO DE FUNCIONAMENTO ===
        business_hours: {
          type: DataTypes.JSON,
          allowNull: true,
        },

        // === REDES SOCIAIS ===
        social_facebook: {
          type: DataTypes.STRING(200),
          allowNull: true,
        },
        social_instagram: {
          type: DataTypes.STRING(200),
          allowNull: true,
        },
        social_linkedin: {
          type: DataTypes.STRING(200),
          allowNull: true,
        },
        social_twitter: {
          type: DataTypes.STRING(200),
          allowNull: true,
        },
        social_youtube: {
          type: DataTypes.STRING(200),
          allowNull: true,
        },

        // === INFORMAÇÕES ADICIONAIS ===
        legal_representative: {
          type: DataTypes.STRING(150),
          allowNull: true,
        },
        legal_representative_cpf: {
          type: DataTypes.STRING(14),
          allowNull: true,
        },
        foundation_date: {
          type: DataTypes.DATEONLY,
          allowNull: true,
        },
        employee_count: {
          type: DataTypes.INTEGER,
          allowNull: true,
        },

        // === TERMOS E POLÍTICAS ===
        terms_of_service_url: {
          type: DataTypes.STRING(500),
          allowNull: true,
        },
        privacy_policy_url: {
          type: DataTypes.STRING(500),
          allowNull: true,
        },

        // === STATUS ===
        is_active: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: true,
        },
        maintenance_mode: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
        },
        maintenance_message: {
          type: DataTypes.TEXT,
          allowNull: true,
        },

        // === METADATA ===
        custom_settings: {
          type: DataTypes.JSON,
          allowNull: true,
        },
      },
      {
        sequelize,
        tableName: 'company_settings',
        timestamps: true,
        underscored: true,
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
      }
    );

    return this;
  }

  static associate(models) {
    // Sem associações por enquanto
  }
}
