import { DataTypes, Model } from 'sequelize';

export default class Client extends Model {
  static init(sequelize) {
    super.init(
      {
        id: {
          type: DataTypes.BIGINT,
          autoIncrement: true,
          primaryKey: true,
        },
        external_id: {
          type: DataTypes.STRING(100),
          allowNull: true,
          unique: true,
        },
        client_type: {
          type: DataTypes.ENUM('person', 'company'),
          defaultValue: 'person',
        },
        full_name: {
          type: DataTypes.STRING(150),
          allowNull: false,
        },
        company_name: {
          type: DataTypes.STRING(150),
          allowNull: true,
        },
        trading_name: {
          type: DataTypes.STRING(150),
          allowNull: true,
        },
        cpf: {
          type: DataTypes.STRING(14),
          allowNull: true,
        },
        cnpj: {
          type: DataTypes.STRING(18),
          allowNull: true,
        },
        email: {
          type: DataTypes.STRING(150),
          allowNull: false,
          validate: {
            isEmail: true,
          },
        },
        phone: {
          type: DataTypes.STRING(50),
          allowNull: true,
        },
        mobile: {
          type: DataTypes.STRING(50),
          allowNull: true,
        },
        whatsapp: {
          type: DataTypes.STRING(50),
          allowNull: true,
        },
        address_street: {
          type: DataTypes.STRING(150),
          allowNull: true,
        },
        address_number: {
          type: DataTypes.STRING(20),
          allowNull: true,
        },
        address_complement: {
          type: DataTypes.STRING(100),
          allowNull: true,
        },
        address_neighborhood: {
          type: DataTypes.STRING(100),
          allowNull: true,
        },
        address_city: {
          type: DataTypes.STRING(100),
          allowNull: true,
        },
        address_state: {
          type: DataTypes.STRING(2),
          allowNull: true,
        },
        address_zipcode: {
          type: DataTypes.STRING(20),
          allowNull: true,
        },
        address_country: {
          type: DataTypes.STRING(50),
          allowNull: true,
        },
        status: {
          type: DataTypes.ENUM(
            'lead',
            'prospect',
            'negotiation',
            'customer',
            'active',
            'at_risk',
            'inactive',
            'churned',
            'win_back',
            'reactivated'
          ),
          defaultValue: 'lead',
        },
        source: {
          type: DataTypes.STRING(100),
          allowNull: true,
        },
        campaign: {
          type: DataTypes.STRING(100),
          allowNull: true,
        },
        segment: {
          type: DataTypes.STRING(50),
          allowNull: true,
        },
        industry: {
          type: DataTypes.STRING(100),
          allowNull: true,
        },
        company_size: {
          type: DataTypes.STRING(50),
          allowNull: true,
        },
        lifetime_value: {
          type: DataTypes.DECIMAL(15, 2),
          defaultValue: 0.0,
        },
        churn_risk_score: {
          type: DataTypes.DECIMAL(3, 2),
          allowNull: true,
        },
        tags: {
          type: DataTypes.JSON,
          allowNull: true,
        },
        metadata: {
          type: DataTypes.JSON,
          allowNull: true,
        },
        first_contact_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        converted_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        churned_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        reactivated_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        assigned_agent_id: {
          type: DataTypes.BIGINT,
          allowNull: true,
          references: {
            model: 'users',
            key: 'id',
          },
        },
        assigned_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        accepted_agent_id: {
          type: DataTypes.BIGINT,
          allowNull: true,
          references: {
            model: 'users',
            key: 'id',
          },
        },
        accepted_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
      },
      {
        sequelize,
        tableName: 'clients',
        timestamps: true,
        underscored: true,
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
        indexes: [
          { fields: ['email'] },
          { fields: ['cpf'] },
          { fields: ['cnpj'] },
          { fields: ['status'] },
          { fields: ['assigned_agent_id'] },
          { fields: ['source'] },
          { fields: ['segment'] },
        ],
      }
    );

    return this;
  }

  static associate(models) {
    this.belongsTo(models.User, { foreignKey: 'assigned_agent_id', as: 'assigned_agent' });
    this.belongsTo(models.User, { foreignKey: 'accepted_agent_id', as: 'accepted_agent' });
    this.hasMany(models.ClientJourney, { foreignKey: 'client_id', as: 'journey' });
    this.hasMany(models.ClientInteraction, { foreignKey: 'client_id', as: 'interactions' });
    this.hasMany(models.Proposal, { foreignKey: 'client_id', as: 'proposals' });
    this.hasMany(models.Contract, { foreignKey: 'client_id', as: 'contracts' });
    this.hasMany(models.Transaction, { foreignKey: 'client_id', as: 'transactions' });
    this.hasOne(models.ClientScore, { foreignKey: 'client_id', as: 'score' });
  }
}
