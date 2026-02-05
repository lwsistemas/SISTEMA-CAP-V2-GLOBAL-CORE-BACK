import { models } from '../database/index.js';
import { logger } from '../Config/logger.js';

/**
 * Middleware para adicionar contexto hierárquico ao request
 *
 * Determina o escopo de dados que o usuário pode acessar baseado em sua role:
 * - Super Admin: Acesso total (todos os times, agentes, clientes)
 * - Admin: Acesso total (todos os times, agentes, clientes)
 * - Manager: Apenas seu(s) time(s) e agentes vinculados
 * - Agent: Apenas seus próprios dados e clientes
 */
export const hierarchyMiddleware = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const userRoles = req.user?.roles || [];

    if (!userId) {
      req.hierarchyContext = {
        level: 'none',
        canAccessAll: false,
        teamIds: [],
        agentProfileId: null
      };
      return next();
    }

    // Super Admin e Admin têm acesso total
    if (userRoles.includes('super-admin') || userRoles.includes('admin')) {
      req.hierarchyContext = {
        level: 'admin',
        canAccessAll: true,
        teamIds: [],
        agentProfileId: null,
        userId
      };
      logger.info(`[Hierarchy] Admin/Super Admin ${userId} - Acesso Total`);
      return next();
    }

    // Manager: buscar times onde é manager
    if (userRoles.includes('manager')) {
      const managedTeams = await models.Team.findAll({
        where: { manager_id: userId },
        attributes: ['id', 'name'],
        raw: true
      });

      const teamIds = managedTeams.map(t => t.id);

      req.hierarchyContext = {
        level: 'manager',
        canAccessAll: false,
        teamIds,
        agentProfileId: null,
        userId,
        teams: managedTeams
      };

      logger.info(`[Hierarchy] Manager ${userId} - Times: [${teamIds.join(', ')}]`);
      return next();
    }

    // Agent: buscar seu agent_profile
    if (userRoles.includes('agent')) {
      const agentProfile = await models.AgentProfile.findOne({
        where: { user_id: userId },
        attributes: ['id', 'agent_code', 'team_id'],
        raw: true
      });

      req.hierarchyContext = {
        level: 'agent',
        canAccessAll: false,
        teamIds: agentProfile?.team_id ? [agentProfile.team_id] : [],
        agentProfileId: agentProfile?.id || null,
        userId,
        agentCode: agentProfile?.agent_code
      };

      logger.info(`[Hierarchy] Agent ${userId} (${agentProfile?.agent_code}) - Team: ${agentProfile?.team_id}`);
      return next();
    }

    // Financial: acesso total a dados financeiros, leitura de clientes/contratos
    if (userRoles.includes('financial')) {
      req.hierarchyContext = {
        level: 'financial',
        canAccessAll: true, // Vê todos os dados financeiros
        teamIds: [],
        agentProfileId: null,
        userId
      };

      logger.info(`[Hierarchy] Financial ${userId} - Acesso Total Financeiro`);
      return next();
    }

    // Support: acesso apenas a clientes e interações (leitura)
    if (userRoles.includes('support')) {
      req.hierarchyContext = {
        level: 'support',
        canAccessAll: true, // Vê todos os clientes (mas sem editar)
        teamIds: [],
        agentProfileId: null,
        userId
      };

      logger.info(`[Hierarchy] Support ${userId} - Acesso Total Clientes/Interações`);
      return next();
    }

    // Usuário sem role específica - acesso limitado
    req.hierarchyContext = {
      level: 'user',
      canAccessAll: false,
      teamIds: [],
      agentProfileId: null,
      userId
    };

    logger.info(`[Hierarchy] User ${userId} - Acesso Limitado`);
    next();

  } catch (error) {
    logger.error('[Hierarchy] Erro ao determinar contexto hierárquico:', error);
    req.hierarchyContext = {
      level: 'error',
      canAccessAll: false,
      teamIds: [],
      agentProfileId: null
    };
    next();
  }
};
