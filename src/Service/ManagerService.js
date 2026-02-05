import ManagerRepository from '../Repositories/ManagerRepository.js';
import { NotFoundError, BadRequestError } from '../exceptions/ApiError.js';
import { models } from '../database/index.js';
import { hashPassword } from '../utils/hash.js';
import WhatsAppService from './WhatsAppService.js';
import { logger } from '../Config/logger.js';

/**
 * Service para lógica de negócio relacionada a Managers
 */
class ManagerService {
  /**
   * Listar todos os managers
   */
  async getAllManagers({ page = 1, limit = 10, status, search } = {}) {
    return await ManagerRepository.findAll({ page, limit, status, search });
  }

  /**
   * Buscar manager por ID
   */
  async getManagerById(id) {
    const manager = await ManagerRepository.findById(id);

    if (!manager) {
      throw new NotFoundError('Manager não encontrado');
    }

    return manager;
  }

  /**
   * Buscar times gerenciados por um manager
   */
  async getTeamsByManagerId(managerId) {
    // Verificar se manager existe
    const manager = await ManagerRepository.findById(managerId);
    if (!manager) {
      throw new NotFoundError('Manager não encontrado');
    }

    return await ManagerRepository.findTeamsByManagerId(managerId);
  }

  /**
   * Obter estatísticas de um manager
   */
  async getManagerStats(managerId) {
    // Verificar se manager existe
    const manager = await ManagerRepository.findById(managerId);
    if (!manager) {
      throw new NotFoundError('Manager não encontrado');
    }

    return await ManagerRepository.getManagerStats(managerId);
  }

  /**
   * Promover usuário a manager
   */
  async promoteToManager(userId) {
    try {
      return await ManagerRepository.create(userId);
    } catch (error) {
      throw new BadRequestError(error.message);
    }
  }

  /**
   * Remover role de manager
   */
  async demoteManager(userId) {
    const isManager = await ManagerRepository.isManager(userId);

    if (!isManager) {
      throw new BadRequestError('Usuário não possui role de manager');
    }

    const removed = await ManagerRepository.remove(userId);

    if (!removed) {
      throw new BadRequestError('Erro ao remover role de manager');
    }

    return { success: true, message: 'Manager removido com sucesso' };
  }

  /**
   * Verificar se usuário é manager
   */
  async isManager(userId) {
    return await ManagerRepository.isManager(userId);
  }

  /**
   * Cadastro completo de manager (User + atribuir role + vincular times)
   */
  async createManagerComplete(data) {
    const { full_name, email, phone, cpf, teams, status } = data;

    // 1. Verificar se email já existe
    const existingUser = await models.User.findOne({ where: { email } });
    if (existingUser) {
      throw new BadRequestError('Email já cadastrado');
    }

    // 2. Verificar se CPF já existe
    const existingCpf = await models.User.findOne({ where: { cpf } });
    if (existingCpf) {
      throw new BadRequestError('CPF já cadastrado');
    }

    // 3. Verificar se todos os times existem
    const teamsData = await models.Team.findAll({
      where: { id: teams }
    });

    if (teamsData.length !== teams.length) {
      throw new NotFoundError('Um ou mais times não encontrados');
    }

    // 4. Buscar role "manager"
    const managerRole = await models.Role.findOne({ where: { slug: 'manager' } });
    if (!managerRole) {
      throw new NotFoundError('Role "manager" não encontrada');
    }

    // 5. Criar User
    const newUser = await models.User.create({
      full_name,
      email,
      phone,
      cpf, // CPF obrigatório
      status: status || 'active',
      first_login: true
    });

    // 6. Criar user_auth com senha temporária
    const passwordHash = await hashPassword('Temp@123');
    await models.UserAuth.create({
      user_id: newUser.id,
      password_hash: passwordHash,
      login_attempts: 0
    });

    // 7. Atribuir role "manager" ao User
    await models.UserRole.create({
      user_id: newUser.id,
      role_id: managerRole.id
    });

    // 8. Vincular times ao manager (atualizar manager_id nos times)
    await models.Team.update(
      { manager_id: newUser.id },
      { where: { id: teams } }
    );

    // 9. Buscar times atualizados
    const updatedTeams = await models.Team.findAll({
      where: { id: teams },
      attributes: ['id', 'name', 'description', 'status']
    });

    // 10. Enviar senha temporária via WhatsApp (não bloqueia criação se falhar)
    if (newUser.phone) {
      try {
        await WhatsAppService.sendTemporaryPassword(newUser.phone, newUser.full_name, 'Temp@123');
        logger.info(`[ManagerService] Senha temporária enviada via WhatsApp para ${newUser.phone}`);
      } catch (error) {
        logger.warn(`[ManagerService] Falha ao enviar WhatsApp para ${newUser.phone}: ${error.message}`);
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
      role: {
        id: managerRole.id,
        name: managerRole.name,
        slug: managerRole.slug
      },
      managedTeams: updatedTeams.map(team => ({
        id: team.id,
        name: team.name,
        description: team.description,
        status: team.status
      }))
    };
  }
}

export default new ManagerService();
