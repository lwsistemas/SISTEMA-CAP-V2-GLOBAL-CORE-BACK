import TeamRepository from '../Repositories/TeamRepository.js';
import { ApiError } from '../exceptions/ApiError.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { logger } from '../Config/logger.js';

export class TeamService {
  /**
   * Listar todos os times
   */
  async getAllTeams(filters, pagination, hierarchyContext) {
    try {
      const result = await TeamRepository.findAll(filters, pagination, hierarchyContext);
      return result;
    } catch (error) {
      logger.error('Erro ao listar times:', error);
      throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Erro ao listar times');
    }
  }

  /**
   * Buscar time por ID
   */
  async getTeamById(id) {
    const team = await TeamRepository.findById(id);
    if (!team) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Time não encontrado');
    }
    return team;
  }

  /**
   * Criar novo time
   */
  async createTeam(data) {
    try {
      // Validar se o gerente existe (opcional, depende das regras de negócio)
      if (data.manager_id) {
        // TODO: Validar se o manager_id é um usuário válido com role de gerente
      }

      const team = await TeamRepository.create(data);
      logger.info(`Time criado: ${team.id} - ${team.name}`);
      return team;
    } catch (error) {
      logger.error('Erro ao criar time:', error);
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Erro ao criar time');
    }
  }

  /**
   * Atualizar time
   */
  async updateTeam(id, data) {
    const team = await TeamRepository.update(id, data);
    if (!team) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Time não encontrado');
    }

    logger.info(`Time atualizado: ${id}`);
    return team;
  }

  /**
   * Deletar time
   */
  async deleteTeam(id) {
    const result = await TeamRepository.delete(id);
    if (!result) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Time não encontrado');
    }

    logger.info(`Time deletado: ${id}`);
    return { message: 'Time deletado com sucesso' };
  }

  /**
   * Buscar times de um gerente
   */
  async getTeamsByManager(managerId) {
    try {
      const teams = await TeamRepository.findByManager(managerId);
      return teams;
    } catch (error) {
      logger.error('Erro ao buscar times do gerente:', error);
      throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Erro ao buscar times do gerente');
    }
  }

  /**
   * Obter estatísticas do time
   */
  async getTeamStats(id) {
    const stats = await TeamRepository.getTeamStats(id);
    if (!stats) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Time não encontrado');
    }
    return stats;
  }
}

export default new TeamService();