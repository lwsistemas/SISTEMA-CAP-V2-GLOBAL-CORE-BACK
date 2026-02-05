import AgentRepository from '../Repositories/AgentRepository.js';
import { NotFoundError, BadRequestError } from '../exceptions/ApiError.js';
import { models } from '../database/index.js';
import { hashPassword } from '../utils/hash.js';
import WhatsAppService from './WhatsAppService.js';
import { logger } from '../Config/logger.js';

/**
 * Service para lógica de negócio relacionada a Agents
 */
class AgentService {
  /**
   * Listar todos os agentes
   */
  async getAllAgents({ page = 1, limit = 10, status, teamId, search, hierarchyContext } = {}) {
    return await AgentRepository.findAll({
      page,
      limit,
      status,
      teamId,
      search,
      hierarchyContext
    });
  }

  /**
   * Buscar agente por ID
   */
  async getAgentById(id, hierarchyContext = null) {
    const agent = await AgentRepository.findById(id, hierarchyContext);

    if (!agent) {
      throw new NotFoundError('Agente não encontrado');
    }

    return agent;
  }

  /**
   * Buscar agente por user_id
   */
  async getAgentByUserId(userId) {
    const agent = await AgentRepository.findByUserId(userId);

    if (!agent) {
      throw new NotFoundError('Perfil de agente não encontrado para este usuário');
    }

    return agent;
  }

  /**
   * Buscar agentes de um time
   */
  async getAgentsByTeamId(teamId) {
    return await AgentRepository.findByTeamId(teamId);
  }

  /**
   * Criar novo perfil de agente
   */
  async createAgent(agentData) {
    // Validar se usuário existe
    const user = await models.User.findByPk(agentData.user_id);
    if (!user) {
      throw new NotFoundError('Usuário não encontrado');
    }

    // Verificar se já existe perfil de agente para este usuário
    const existingAgent = await AgentRepository.findByUserId(agentData.user_id);
    if (existingAgent) {
      throw new BadRequestError('Já existe um perfil de agente para este usuário');
    }

    // Verificar se agent_code já existe
    if (agentData.agent_code) {
      const existingCode = await models.AgentProfile.findOne({
        where: { agent_code: agentData.agent_code }
      });
      if (existingCode) {
        throw new BadRequestError('Código de agente já está em uso');
      }
    }

    // Validar team_id se fornecido
    if (agentData.team_id) {
      const team = await models.Team.findByPk(agentData.team_id);
      if (!team) {
        throw new NotFoundError('Time não encontrado');
      }
    }

    // Validar supervisor_id se fornecido
    if (agentData.supervisor_id) {
      const supervisor = await models.User.findByPk(agentData.supervisor_id);
      if (!supervisor) {
        throw new NotFoundError('Supervisor não encontrado');
      }
    }

    return await AgentRepository.create(agentData);
  }

  /**
   * Atualizar perfil de agente
   */
  async updateAgent(id, agentData, hierarchyContext = null) {
    // Verificar se agente existe
    const existingAgent = await AgentRepository.findById(id, hierarchyContext);
    if (!existingAgent) {
      throw new NotFoundError('Agente não encontrado');
    }

    // Validar agent_code se está sendo alterado
    if (agentData.agent_code && agentData.agent_code !== existingAgent.agent_code) {
      const existingCode = await models.AgentProfile.findOne({
        where: { agent_code: agentData.agent_code }
      });
      if (existingCode) {
        throw new BadRequestError('Código de agente já está em uso');
      }
    }

    // Validar team_id se fornecido
    if (agentData.team_id !== undefined && agentData.team_id !== null) {
      const team = await models.Team.findByPk(agentData.team_id);
      if (!team) {
        throw new NotFoundError('Time não encontrado');
      }
    }

    // Validar supervisor_id se fornecido
    if (agentData.supervisor_id !== undefined && agentData.supervisor_id !== null) {
      const supervisor = await models.User.findByPk(agentData.supervisor_id);
      if (!supervisor) {
        throw new NotFoundError('Supervisor não encontrado');
      }
    }

    const updatedAgent = await AgentRepository.update(id, agentData, hierarchyContext);

    if (!updatedAgent) {
      throw new BadRequestError('Erro ao atualizar agente');
    }

    return updatedAgent;
  }

  /**
   * Deletar perfil de agente
   */
  async deleteAgent(id, hierarchyContext = null) {
    const agent = await AgentRepository.findById(id, hierarchyContext);

    if (!agent) {
      throw new NotFoundError('Agente não encontrado');
    }

    const deleted = await AgentRepository.delete(id, hierarchyContext);

    if (!deleted) {
      throw new BadRequestError('Erro ao deletar agente');
    }

    return { success: true, message: 'Agente deletado com sucesso' };
  }

  /**
   * Obter estatísticas de um agente
   */
  async getAgentStats(agentId, hierarchyContext = null) {
    const stats = await AgentRepository.getAgentStats(agentId, hierarchyContext);

    if (!stats) {
      throw new NotFoundError('Agente não encontrado');
    }

    return stats;
  }

  /**
   * Atribuir agente a um time
   */
  async assignAgentToTeam(agentId, teamId, hierarchyContext = null) {
    // Verificar se time existe
    const team = await models.Team.findByPk(teamId);
    if (!team) {
      throw new NotFoundError('Time não encontrado');
    }

    const updatedAgent = await AgentRepository.assignToTeam(agentId, teamId, hierarchyContext);

    if (!updatedAgent) {
      throw new NotFoundError('Agente não encontrado ou sem permissão');
    }

    return updatedAgent;
  }

  /**
   * Remover agente de um time
   */
  async removeAgentFromTeam(agentId, hierarchyContext = null) {
    const updatedAgent = await AgentRepository.removeFromTeam(agentId, hierarchyContext);

    if (!updatedAgent) {
      throw new NotFoundError('Agente não encontrado ou sem permissão');
    }

    return updatedAgent;
  }

  /**
   * Contar agentes por status
   */
  async getAgentCountByStatus(hierarchyContext = null) {
    return await AgentRepository.countByStatus(hierarchyContext);
  }

  /**
   * Cadastro completo de agente (User + AgentProfile + atribuir role)
   */
  async createAgentComplete(data) {
    const { agent_code, department, position, commission_rate, team_id, status, user } = data;

    // 1. Verificar se email já existe
    const existingEmail = await models.User.findOne({ where: { email: user.email } });
    if (existingEmail) {
      throw new BadRequestError('Email já cadastrado');
    }

    // 2. Verificar se CPF já existe
    const existingCpf = await models.User.findOne({ where: { cpf: user.cpf } });
    if (existingCpf) {
      throw new BadRequestError('CPF já cadastrado');
    }

    // 3. Verificar se team existe
    const team = await models.Team.findByPk(team_id);
    if (!team) {
      throw new NotFoundError('Time não encontrado');
    }

    // 4. Verificar se agent_code já existe
    const existingAgentCode = await models.AgentProfile.findOne({ where: { agent_code } });
    if (existingAgentCode) {
      throw new BadRequestError('Código de agente já cadastrado');
    }

    // 5. Buscar role "agent"
    const agentRole = await models.Role.findOne({ where: { slug: 'agent' } });
    if (!agentRole) {
      throw new NotFoundError('Role "agent" não encontrada');
    }

    // 6. Criar User
    const newUser = await models.User.create({
      full_name: user.full_name,
      email: user.email,
      phone: user.phone,
      cpf: user.cpf, // CPF obrigatório
      status: 'active',
      first_login: true
    });

    // 7. Criar user_auth com senha temporária
    const passwordHash = await hashPassword('Temp@123');
    await models.UserAuth.create({
      user_id: newUser.id,
      password_hash: passwordHash,
      login_attempts: 0
    });

    // 8. Atribuir role "agent" ao User
    await models.UserRole.create({
      user_id: newUser.id,
      role_id: agentRole.id
    });

    // 9. Criar AgentProfile
    const agentProfile = await models.AgentProfile.create({
      user_id: newUser.id,
      agent_code,
      department: department || null,
      position: position || 'AGENTE',
      commission_rate: commission_rate || null,
      team_id,
      status: status || 'active'
    });

    // 10. Enviar senha temporária via WhatsApp (não bloqueia criação se falhar)
    if (newUser.phone) {
      try {
        await WhatsAppService.sendTemporaryPassword(newUser.phone, newUser.full_name, 'Temp@123');
        logger.info(`[AgentService] Senha temporária enviada via WhatsApp para ${newUser.phone}`);
      } catch (error) {
        logger.warn(`[AgentService] Falha ao enviar WhatsApp para ${newUser.phone}: ${error.message}`);
      }
    }

    // 11. Retornar dados completos
    return {
      user: {
        id: newUser.id,
        full_name: newUser.full_name,
        email: newUser.email,
        phone: newUser.phone,
        status: newUser.status
      },
      agent: {
        id: agentProfile.id,
        agent_code: agentProfile.agent_code,
        department: agentProfile.department,
        position: agentProfile.position,
        commission_rate: agentProfile.commission_rate,
        team_id: agentProfile.team_id,
        status: agentProfile.status
      },
      team: {
        id: team.id,
        name: team.name,
        manager_id: team.manager_id
      }
    };
  }
}

export default new AgentService();
