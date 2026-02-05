import TeamService from '../Service/TeamService.js';
import { ApiResponse } from '../dto/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export class TeamController {
  /**
   * @desc    Listar todos os times
   * @route   GET /api/v1/teams
   * @access  Private
   */
  getAllTeams = asyncHandler(async (req, res) => {
    const { page, limit, status } = req.query;
    const filters = { status };
    const pagination = { page: parseInt(page) || 1, limit: parseInt(limit) || 10 };

    const result = await TeamService.getAllTeams(filters, pagination, req.hierarchyContext);

    return ApiResponse.paginated(
      res,
      result.teams,
      { page: result.page, limit: result.limit, total: result.total },
      'Times listados com sucesso'
    );
  });

  /**
   * @desc    Buscar time por ID
   * @route   GET /api/v1/teams/:id
   * @access  Private
   */
  getTeamById = asyncHandler(async (req, res) => {
    const team = await TeamService.getTeamById(req.params.id);
    return ApiResponse.success(res, team, 'Time encontrado com sucesso');
  });

  /**
   * @desc    Criar novo time
   * @route   POST /api/v1/teams
   * @access  Private (Manager/Admin)
   */
  createTeam = asyncHandler(async (req, res) => {
    const team = await TeamService.createTeam(req.body);
    return ApiResponse.created(res, team, 'Time criado com sucesso');
  });

  /**
   * @desc    Atualizar time
   * @route   PUT /api/v1/teams/:id
   * @access  Private (Manager/Admin)
   */
  updateTeam = asyncHandler(async (req, res) => {
    const team = await TeamService.updateTeam(req.params.id, req.body);
    return ApiResponse.success(res, team, 'Time atualizado com sucesso');
  });

  /**
   * @desc    Deletar time
   * @route   DELETE /api/v1/teams/:id
   * @access  Private (Admin)
   */
  deleteTeam = asyncHandler(async (req, res) => {
    await TeamService.deleteTeam(req.params.id);
    return ApiResponse.success(res, null, 'Time deletado com sucesso');
  });

  /**
   * @desc    Buscar times de um gerente
   * @route   GET /api/v1/teams/manager/:managerId
   * @access  Private
   */
  getTeamsByManager = asyncHandler(async (req, res) => {
    const teams = await TeamService.getTeamsByManager(req.params.managerId);
    return ApiResponse.success(res, teams, 'Times do gerente listados com sucesso');
  });

  /**
   * @desc    Obter estatísticas do time
   * @route   GET /api/v1/teams/:id/stats
   * @access  Private
   */
  getTeamStats = asyncHandler(async (req, res) => {
    const stats = await TeamService.getTeamStats(req.params.id);
    return ApiResponse.success(res, stats, 'Estatísticas do time obtidas com sucesso');
  });
}

export default new TeamController();
