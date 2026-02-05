import DashboardService from '../Service/DashboardService.js';
import { ApiResponse } from '../dto/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

class DashboardController {
  /**
   * @route GET /api/v1/dashboard/summary
   * @desc Obter resumo completo do dashboard
   * @access Private
   */
  getDashboardSummary = asyncHandler(async (req, res) => {
    const { month, year } = req.query;
    const hierarchyContext = req.hierarchyContext;

    const filters = {
      month: month ? parseInt(month) : undefined,
      year: year ? parseInt(year) : undefined
    };

    const summary = await DashboardService.getDashboardSummary(filters, hierarchyContext);

    return ApiResponse.success(res, summary, 'Resumo do dashboard obtido com sucesso');
  });

  /**
   * @route GET /api/v1/dashboard/clients
   * @desc Obter resumo de clientes
   * @access Private
   */
  getClientsSummary = asyncHandler(async (req, res) => {
    const summary = await DashboardService.getClientsSummary();

    return ApiResponse.success(res, summary, 'Resumo de clientes obtido com sucesso');
  });

  /**
   * @route GET /api/v1/dashboard/teams
   * @desc Obter resumo de times
   * @access Private
   */
  getTeamsSummary = asyncHandler(async (req, res) => {
    const hierarchyContext = req.hierarchyContext;
    const summary = await DashboardService.getTeamsSummary(hierarchyContext);

    return ApiResponse.success(res, summary, 'Resumo de times obtido com sucesso');
  });

  /**
   * @route GET /api/v1/dashboard/agents
   * @desc Obter resumo de agentes
   * @access Private
   */
  getAgentsSummary = asyncHandler(async (req, res) => {
    const hierarchyContext = req.hierarchyContext;
    const summary = await DashboardService.getAgentsSummary(hierarchyContext);

    return ApiResponse.success(res, summary, 'Resumo de agentes obtido com sucesso');
  });

  /**
   * @route GET /api/v1/dashboard/financial
   * @desc Obter resumo financeiro
   * @access Private
   */
  getFinancialSummary = asyncHandler(async (req, res) => {
    const { month, year } = req.query;

    const summary = await DashboardService.getFinancialSummary(
      month ? parseInt(month) : undefined,
      year ? parseInt(year) : undefined
    );

    return ApiResponse.success(res, summary, 'Resumo financeiro obtido com sucesso');
  });
}

export default new DashboardController();
