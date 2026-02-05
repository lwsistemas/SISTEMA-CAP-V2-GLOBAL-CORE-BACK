import DashboardRepository from '../Repositories/DashboardRepository.js';
import { ApiError } from '../exceptions/ApiError.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { logger } from '../Config/logger.js';

export class DashboardService {
  /**
   * Obter resumo completo do dashboard
   */
  async getDashboardSummary(filters = {}, hierarchyContext = {}) {
    try {
      logger.info('Buscando resumo do dashboard', { filters, level: hierarchyContext?.level });

      const summary = await DashboardRepository.getDashboardSummary(filters, hierarchyContext);

      logger.info('Resumo do dashboard obtido com sucesso');
      return summary;
    } catch (error) {
      logger.error('Erro ao buscar resumo do dashboard:', error);
      throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Erro ao buscar resumo do dashboard');
    }
  }

  /**
   * Obter apenas resumo de clientes
   */
  async getClientsSummary(hierarchyContext = {}) {
    try {
      logger.info('Buscando resumo de clientes');

      const summary = await DashboardRepository.getClientsSummary(hierarchyContext);

      logger.info('Resumo de clientes obtido com sucesso');
      return summary;
    } catch (error) {
      logger.error('Erro ao buscar resumo de clientes:', error);
      throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Erro ao buscar resumo de clientes');
    }
  }

  /**
   * Obter apenas resumo de times
   */
  async getTeamsSummary(hierarchyContext = {}) {
    try {
      logger.info('Buscando resumo de times');

      const summary = await DashboardRepository.getTeamsSummary(hierarchyContext);

      logger.info('Resumo de times obtido com sucesso');
      return summary;
    } catch (error) {
      logger.error('Erro ao buscar resumo de times:', error);
      throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Erro ao buscar resumo de times');
    }
  }

  /**
   * Obter apenas resumo de agentes
   */
  async getAgentsSummary(hierarchyContext = {}) {
    try {
      logger.info('Buscando resumo de agentes');

      const summary = await DashboardRepository.getAgentsSummary(hierarchyContext);

      logger.info('Resumo de agentes obtido com sucesso');
      return summary;
    } catch (error) {
      logger.error('Erro ao buscar resumo de agentes:', error);
      throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Erro ao buscar resumo de agentes');
    }
  }

  /**
   * Obter apenas resumo financeiro
   */
  async getFinancialSummary(month, year) {
    try {
      logger.info('Buscando resumo financeiro', { month, year });

      const summary = await DashboardRepository.getFinancialSummary(month, year);

      logger.info('Resumo financeiro obtido com sucesso');
      return summary;
    } catch (error) {
      logger.error('Erro ao buscar resumo financeiro:', error);
      throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Erro ao buscar resumo financeiro');
    }
  }
}

export default new DashboardService();
