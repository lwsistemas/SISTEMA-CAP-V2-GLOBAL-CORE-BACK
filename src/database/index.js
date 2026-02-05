import { Sequelize } from 'sequelize';
import { config } from '../Config/env.js';
import { logger } from '../Config/logger.js';

// Importar models
import User from '../Model/UserModel.js';
import UserAuth from '../Model/UserAuthModel.js';
import Role from '../Model/RoleModel.js';
import UserRole from '../Model/UserRoleModel.js';
import AgentProfile from '../Model/AgentProfileModel.js';
import Client from '../Model/ClientModel.js';
import ClientJourney from '../Model/ClientJourneyModel.js';
import ClientInteraction from '../Model/ClientInteractionModel.js';
import Proposal from '../Model/ProposalModel.js';
import Contract from '../Model/ContractModel.js';
import Transaction from '../Model/TransactionModel.js';
import ClientScore from '../Model/ClientScoreModel.js';
import Team from '../Model/TeamModel.js';
import CompanySettings from '../Model/CompanySettingsModel.js';
import LeadDistributionRule from '../Model/LeadDistributionRuleModel.js';
import JobQueue from '../Model/JobQueueModel.js';
import Notification from '../Model/NotificationModel.js';

const sequelize = new Sequelize(
  config.database.name,
  config.database.user,
  config.database.password,
  {
    host: config.database.host,
    port: config.database.port,
    dialect: config.database.dialect,
    logging: config.database.logging ? (msg) => logger.debug(msg) : false,
    timezone: '-03:00',
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
    define: {
      timestamps: true,
      underscored: true,
      underscoredAll: true,
      paranoid: true,
    },
  }
);

// Inicializar models
const models = {
  User: User.init(sequelize),
  UserAuth: UserAuth.init(sequelize),
  Role: Role.init(sequelize),
  UserRole: UserRole.init(sequelize),
  AgentProfile: AgentProfile.init(sequelize),
  Client: Client.init(sequelize),
  ClientJourney: ClientJourney.init(sequelize),
  ClientInteraction: ClientInteraction.init(sequelize),
  Proposal: Proposal.init(sequelize),
  Contract: Contract.init(sequelize),
  Transaction: Transaction.init(sequelize),
  ClientScore: ClientScore.init(sequelize),
  Team: Team.init(sequelize),
  CompanySettings: CompanySettings.init(sequelize),
  LeadDistributionRule: LeadDistributionRule.init(sequelize),
  JobQueue: JobQueue.init(sequelize),
  Notification: Notification.initModel(sequelize),
};

// Configurar associações
Object.values(models)
  .filter((model) => typeof model.associate === 'function')
  .forEach((model) => model.associate(models));

export const testConnection = async () => {
  try {
    await sequelize.authenticate();
    logger.info('✅ Conexão com MySQL estabelecida com sucesso');
    return true;
  } catch (error) {
    logger.error('❌ Erro ao conectar com MySQL:', error);
    return false;
  }
};

export { sequelize, models };
export default sequelize;
