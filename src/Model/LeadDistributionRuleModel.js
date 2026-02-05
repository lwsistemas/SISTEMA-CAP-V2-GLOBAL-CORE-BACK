import { DataTypes, Model } from 'sequelize';

export default class LeadDistributionRule extends Model {
  static init(sequelize) {
    super.init(
      {
        id: {
          type: DataTypes.BIGINT,
          primaryKey: true,
          autoIncrement: true
        },
        rule_name: {
          type: DataTypes.STRING(100),
          allowNull: false
        },
        priority: {
          type: DataTypes.INTEGER,
          allowNull: false,
          defaultValue: 0
        },
        is_active: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: true
        },

        // Condições
        source: {
          type: DataTypes.STRING(50),
          allowNull: true
        },
        campaign: {
          type: DataTypes.STRING(100),
          allowNull: true
        },
        client_type: {
          type: DataTypes.ENUM('person', 'company'),
          allowNull: true
        },
        segment: {
          type: DataTypes.STRING(50),
          allowNull: true
        },

        // Ação
        target_team_id: {
          type: DataTypes.BIGINT,
          allowNull: false
        },
        distribution_method: {
          type: DataTypes.ENUM('round_robin', 'least_busy', 'random', 'manual'),
          allowNull: false,
          defaultValue: 'round_robin'
        },
        auto_assign: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: true
        },

        // Notificações
        notify_agent: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: true
        },
        notify_manager: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false
        },

        // VoIP
        enable_auto_call: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false
        },

        // Metadata
        conditions_json: {
          type: DataTypes.JSON,
          allowNull: true
        }
      },
      {
        sequelize,
        tableName: 'lead_distribution_rules',
        timestamps: true,
        paranoid: true,
        underscored: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at'
      }
    );

    return this;
  }

  static associate(models) {
    this.belongsTo(models.Team, {
      foreignKey: 'target_team_id',
      as: 'target_team'
    });
  }

  /**
   * Verifica se o lead atende às condições da regra
   */
  matchesLead(leadData) {
    // Source
    if (this.source && this.source !== leadData.source) {
      return false;
    }

    // Campaign
    if (this.campaign && this.campaign !== leadData.campaign) {
      return false;
    }

    // Client Type
    if (this.client_type && this.client_type !== leadData.client_type) {
      return false;
    }

    // Segment
    if (this.segment && this.segment !== leadData.segment) {
      return false;
    }

    // Condições avançadas em JSON
    if (this.conditions_json) {
      // Aqui você pode implementar lógica mais complexa
      // Ex: condições com operadores OR, AND, regex, etc
    }

    return true;
  }
}
