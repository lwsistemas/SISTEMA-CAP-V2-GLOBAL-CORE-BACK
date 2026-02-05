import AgentService from '../Service/AgentService.js';

/**
 * Controller para gerenciamento de Agents
 */
class AgentController {
  /**
   * Listar todos os agentes
   */
  async getAllAgents(req, res, next) {
    try {
      const { page, limit, status, teamId, search } = req.query;
      const hierarchyContext = req.hierarchyContext;

      const result = await AgentService.getAllAgents({
        page,
        limit,
        status,
        teamId,
        search,
        hierarchyContext
      });

      return res.status(200).json({
        success: true,
        message: 'Agentes listados com sucesso',
        data: result.agents,
        pagination: result.pagination
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Buscar agente por ID
   */
  async getAgentById(req, res, next) {
    try {
      const { id } = req.params;
      const hierarchyContext = req.hierarchyContext;

      const agent = await AgentService.getAgentById(id, hierarchyContext);

      return res.status(200).json({
        success: true,
        message: 'Agente encontrado',
        data: agent
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Buscar agente por user_id
   */
  async getAgentByUserId(req, res, next) {
    try {
      const { userId } = req.params;

      const agent = await AgentService.getAgentByUserId(userId);

      return res.status(200).json({
        success: true,
        message: 'Agente encontrado',
        data: agent
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Buscar agentes de um time
   */
  async getAgentsByTeamId(req, res, next) {
    try {
      const { teamId } = req.params;

      const agents = await AgentService.getAgentsByTeamId(teamId);

      return res.status(200).json({
        success: true,
        message: 'Agentes do time obtidos com sucesso',
        data: agents
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Criar novo perfil de agente
   */
  async createAgent(req, res, next) {
    try {
      const agentData = req.body;

      const agent = await AgentService.createAgent(agentData);

      return res.status(201).json({
        success: true,
        message: 'Agente criado com sucesso',
        data: agent
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Atualizar perfil de agente
   */
  async updateAgent(req, res, next) {
    try {
      const { id } = req.params;
      const agentData = req.body;
      const hierarchyContext = req.hierarchyContext;

      const agent = await AgentService.updateAgent(id, agentData, hierarchyContext);

      return res.status(200).json({
        success: true,
        message: 'Agente atualizado com sucesso',
        data: agent
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Deletar perfil de agente
   */
  async deleteAgent(req, res, next) {
    try {
      const { id } = req.params;
      const hierarchyContext = req.hierarchyContext;

      const result = await AgentService.deleteAgent(id, hierarchyContext);

      return res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Obter estatísticas de um agente
   */
  async getAgentStats(req, res, next) {
    try {
      const { id } = req.params;
      const hierarchyContext = req.hierarchyContext;

      const stats = await AgentService.getAgentStats(id, hierarchyContext);

      return res.status(200).json({
        success: true,
        message: 'Estatísticas do agente obtidas com sucesso',
        data: stats
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Atribuir agente a um time
   */
  async assignAgentToTeam(req, res, next) {
    try {
      const { id } = req.params;
      const { teamId } = req.body;
      const hierarchyContext = req.hierarchyContext;

      const agent = await AgentService.assignAgentToTeam(id, teamId, hierarchyContext);

      return res.status(200).json({
        success: true,
        message: 'Agente atribuído ao time com sucesso',
        data: agent
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Remover agente de um time
   */
  async removeAgentFromTeam(req, res, next) {
    try {
      const { id } = req.params;
      const hierarchyContext = req.hierarchyContext;

      const agent = await AgentService.removeAgentFromTeam(id, hierarchyContext);

      return res.status(200).json({
        success: true,
        message: 'Agente removido do time com sucesso',
        data: agent
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Contar agentes por status
   */
  async getAgentCountByStatus(req, res, next) {
    try {
      const hierarchyContext = req.hierarchyContext;

      const counts = await AgentService.getAgentCountByStatus(hierarchyContext);

      return res.status(200).json({
        success: true,
        message: 'Contagem de agentes por status obtida com sucesso',
        data: counts
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cadastro completo de agente (User + AgentProfile)
   */
  async createAgentComplete(req, res, next) {
    try {
      const { agent_code, department, position, commission_rate, team_id, status, user } = req.body;

      // Validação básica
      if (!agent_code || !team_id || !user || !user.full_name || !user.email || !user.phone || !user.cpf) {
        return res.status(400).json({
          success: false,
          message: 'Dados obrigatórios: agent_code, team_id, user.full_name, user.email, user.phone, user.cpf'
        });
      }

      const result = await AgentService.createAgentComplete({
        agent_code,
        department,
        position,
        commission_rate,
        team_id: parseInt(team_id),
        status: status || 'active',
        user
      });

      return res.status(201).json({
        success: true,
        message: 'Agente criado com sucesso',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new AgentController();
