import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../dto/ApiResponse.js';
import AgentStatusService from '../Service/AgentStatusService.js';
import { models } from '../database/index.js';

class AgentStatusController {
  /**
   * @route POST /api/v1/agents/status
   * @desc Define status do agente (available, busy, away, offline)
   * @access Private (Agent)
   */
  setStatus = asyncHandler(async (req, res) => {
    const { status, metadata } = req.body;
    const agentId = req.user.id;

    const result = await AgentStatusService.setStatus(agentId, status, metadata);

    return ApiResponse.success(
      res,
      result,
      `Status alterado para ${status}`
    );
  });

  /**
   * @route GET /api/v1/agents/status/me
   * @desc Obtém meu status atual
   * @access Private (Agent)
   */
  getMyStatus = asyncHandler(async (req, res) => {
    const agentId = req.user.id;
    const status = await AgentStatusService.getStatus(agentId);

    return ApiResponse.success(res, status);
  });

  /**
   * @route GET /api/v1/agents/status/:id
   * @desc Obtém status de um agente específico
   * @access Private (Manager, Admin)
   */
  getAgentStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const status = await AgentStatusService.getStatus(parseInt(id));

    return ApiResponse.success(res, status);
  });

  /**
   * @route GET /api/v1/agents/status/team/:teamId
   * @desc Lista status de todos agentes de um time
   * @access Private (Manager, Admin)
   */
  getTeamStatus = asyncHandler(async (req, res) => {
    const { teamId } = req.params;

    // Buscar agentes do time no MySQL
    const agents = await models.User.findAll({
      attributes: ['id', 'full_name', 'email'],
      include: [{
        model: models.AgentProfile,
        as: 'agent_profile',
        where: { team_id: teamId, is_active: true },
        required: true
      }]
    });

    const agentIds = agents.map(a => a.id);

    // Buscar status no Redis
    const statuses = await AgentStatusService.getMultipleStatus(agentIds);

    // Merge dados MySQL + Redis
    const result = agents.map(agent => {
      const redisStatus = statuses.find(s => s.agent_id === agent.id);
      return {
        id: agent.id,
        full_name: agent.full_name,
        email: agent.email,
        ...redisStatus
      };
    });

    return ApiResponse.success(res, result);
  });

  /**
   * @route GET /api/v1/agents/status/online
   * @desc Lista todos agentes online
   * @access Private (Manager, Admin)
   */
  getOnlineAgents = asyncHandler(async (req, res) => {
    const onlineIds = await AgentStatusService.getOnlineAgents();

    // Buscar dados completos do MySQL
    const agents = await models.User.findAll({
      where: { id: onlineIds },
      attributes: ['id', 'full_name', 'email'],
      include: [{
        model: models.AgentProfile,
        as: 'agent_profile',
        attributes: ['agent_code', 'team_id']
      }]
    });

    // Buscar status do Redis
    const statuses = await AgentStatusService.getMultipleStatus(onlineIds);

    const result = agents.map(agent => {
      const redisStatus = statuses.find(s => s.agent_id === agent.id);
      return {
        id: agent.id,
        full_name: agent.full_name,
        email: agent.email,
        agent_code: agent.agent_profile?.agent_code,
        team_id: agent.agent_profile?.team_id,
        ...redisStatus
      };
    });

    return ApiResponse.success(res, result);
  });

  /**
   * @route GET /api/v1/agents/status/available
   * @desc Lista agentes disponíveis (status=available)
   * @access Private (Manager, Admin)
   */
  getAvailableAgents = asyncHandler(async (req, res) => {
    const availableIds = await AgentStatusService.getAvailableAgents();

    const agents = await models.User.findAll({
      where: { id: availableIds },
      attributes: ['id', 'full_name', 'email'],
      include: [{
        model: models.AgentProfile,
        as: 'agent_profile',
        attributes: ['agent_code', 'team_id']
      }]
    });

    const statuses = await AgentStatusService.getMultipleStatus(availableIds);

    const result = agents.map(agent => {
      const redisStatus = statuses.find(s => s.agent_id === agent.id);
      return {
        id: agent.id,
        full_name: agent.full_name,
        email: agent.email,
        agent_code: agent.agent_profile?.agent_code,
        team_id: agent.agent_profile?.team_id,
        ...redisStatus
      };
    });

    return ApiResponse.success(res, result);
  });

  /**
   * @route POST /api/v1/agents/status/heartbeat
   * @desc Heartbeat - mantém agente online
   * @access Private (Agent)
   */
  heartbeat = asyncHandler(async (req, res) => {
    const agentId = req.user.id;
    const result = await AgentStatusService.heartbeat(agentId);

    return ApiResponse.success(res, result);
  });

  /**
   * @route POST /api/v1/agents/call/start
   * @desc Iniciar chamada (muda status para busy)
   * @access Private (Agent)
   */
  startCall = asyncHandler(async (req, res) => {
    const { call_id } = req.body;
    const agentId = req.user.id;

    await AgentStatusService.startCall(agentId, call_id);

    return ApiResponse.success(
      res,
      { agent_id: agentId, call_id, status: 'busy' },
      'Chamada iniciada'
    );
  });

  /**
   * @route POST /api/v1/agents/call/end
   * @desc Finalizar chamada (volta para available)
   * @access Private (Agent)
   */
  endCall = asyncHandler(async (req, res) => {
    const agentId = req.user.id;

    await AgentStatusService.endCall(agentId);

    return ApiResponse.success(
      res,
      { agent_id: agentId, status: 'available' },
      'Chamada finalizada'
    );
  });

  /**
   * @route GET /api/v1/agents/status/stats
   * @desc Estatísticas gerais de status
   * @access Private (Manager, Admin)
   */
  getStats = asyncHandler(async (req, res) => {
    const stats = await AgentStatusService.getStats();

    return ApiResponse.success(res, stats);
  });
}

export default new AgentStatusController();
