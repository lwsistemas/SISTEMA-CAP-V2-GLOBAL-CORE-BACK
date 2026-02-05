import UserRepository from '../Repositories/UserRepository.js';
import UserAuthRepository from '../Repositories/UserAuthRepository.js';
import { ConflictError, ValidationError, NotFoundError, BadRequestError } from '../exceptions/ApiError.js';
import { hashPassword, comparePassword } from '../utils/hash.js';
import { isEmail, isCPF } from '../utils/validators.js';
import { models } from '../database/index.js';
import WhatsAppService from './WhatsAppService.js';
import { logger } from '../Config/logger.js';
import crypto from 'crypto';

export class UserService {
  constructor(userRepository, userAuthRepository) {
    this.userRepository = userRepository;
    this.userAuthRepository = userAuthRepository;
  }

  async getAllUsers(filters) {
    return this.userRepository.findAll(filters);
  }

  async getUserById(id) {
    return this.userRepository.findById(id);
  }

  async createUser(userData) {
    // Validações
    if (!isEmail(userData.email)) {
      throw new ValidationError('Email inválido');
    }

    if (userData.cpf && !isCPF(userData.cpf)) {
      throw new ValidationError('CPF inválido');
    }

    // Verificar duplicidade
    const existingUser = await this.userRepository.findByEmail(userData.email);
    if (existingUser) {
      throw new ConflictError('Email já cadastrado');
    }

    if (userData.cpf) {
      const existingCPF = await this.userRepository.findByCPF(userData.cpf);
      if (existingCPF) {
        throw new ConflictError('CPF já cadastrado');
      }
    }

    // Criar usuário
    const user = await this.userRepository.create(userData);

    // Criar autenticação
    if (userData.password) {
      const passwordHash = await hashPassword(userData.password);
      await this.userAuthRepository.create({
        user_id: user.id,
        password_hash: passwordHash,
      });
    }

    return this.userRepository.findById(user.id);
  }

  async updateUser(id, userData) {
    // Validações
    if (userData.email && !isEmail(userData.email)) {
      throw new ValidationError('Email inválido');
    }

    if (userData.cpf && !isCPF(userData.cpf)) {
      throw new ValidationError('CPF inválido');
    }

    // Verificar duplicidade de email
    if (userData.email) {
      const existingUser = await this.userRepository.findByEmail(userData.email);
      if (existingUser && existingUser.id !== id) {
        throw new ConflictError('Email já cadastrado');
      }
    }

    return this.userRepository.update(id, userData);
  }

  async deleteUser(id) {
    return this.userRepository.delete(id);
  }

  async updateUserStatus(id, status) {
    return this.userRepository.updateStatus(id, status);
  }

  async changePassword(id, oldPassword, newPassword) {
    const user = await this.userRepository.findById(id);
    const auth = await this.userAuthRepository.findByUserId(user.id);

    // Verificar senha antiga
    const isValidPassword = await comparePassword(oldPassword, auth.password_hash);
    if (!isValidPassword) {
      throw new ValidationError('Senha atual incorreta');
    }

    // Atualizar senha
    const passwordHash = await hashPassword(newPassword);
    await this.userAuthRepository.updatePassword(user.id, passwordHash);

    return { message: 'Senha alterada com sucesso' };
  }

  /**
   * Buscar usuários por role
   */
  async getUsersByRole(roleSlug, { page, limit }) {
    return this.userRepository.findByRole(roleSlug, { page, limit });
  }

  /**
   * Atribuir roles a um usuário (substitui roles existentes)
   */
  async assignRoles(userId, roleIds) {
    const user = await this.userRepository.findById(userId);

    // Validar se roles existem
    const roles = await models.Role.findAll({
      where: { id: roleIds }
    });

    if (roles.length !== roleIds.length) {
      throw new NotFoundError('Uma ou mais roles não encontradas');
    }

    // Remover roles antigas
    await models.UserRole.destroy({ where: { user_id: userId } });

    // Adicionar novas roles
    const userRoles = roleIds.map(roleId => ({
      user_id: userId,
      role_id: roleId
    }));

    await models.UserRole.bulkCreate(userRoles);

    logger.info(`[UserService] Roles atualizadas para usuário ${userId}`);

    return this.userRepository.findById(userId);
  }

  /**
   * Adicionar role a um usuário (sem remover existentes)
   */
  async addRole(userId, roleId) {
    const user = await this.userRepository.findById(userId);

    // Validar se role existe
    const role = await models.Role.findByPk(roleId);
    if (!role) {
      throw new NotFoundError('Role não encontrada');
    }

    // Verificar se já possui
    const existing = await models.UserRole.findOne({
      where: { user_id: userId, role_id: roleId }
    });

    if (existing) {
      throw new BadRequestError('Usuário já possui esta role');
    }

    await models.UserRole.create({ user_id: userId, role_id: roleId });

    logger.info(`[UserService] Role ${roleId} adicionada ao usuário ${userId}`);

    return this.userRepository.findById(userId);
  }

  /**
   * Remover role de um usuário
   */
  async removeRole(userId, roleId) {
    const user = await this.userRepository.findById(userId);

    const deleted = await models.UserRole.destroy({
      where: { user_id: userId, role_id: roleId }
    });

    if (!deleted) {
      throw new NotFoundError('Usuário não possui esta role');
    }

    logger.info(`[UserService] Role ${roleId} removida do usuário ${userId}`);

    return this.userRepository.findById(userId);
  }

  /**
   * Resetar senha (admin) - gera senha temporária e envia via WhatsApp
   */
  async resetPassword(userId) {
    const user = await this.userRepository.findById(userId);

    if (!user.phone) {
      throw new BadRequestError('Usuário não possui telefone cadastrado');
    }

    // Gerar senha temporária
    const tempPassword = crypto.randomBytes(4).toString('hex').toUpperCase(); // 8 caracteres
    const passwordHash = await hashPassword(tempPassword);

    // Atualizar senha
    await this.userAuthRepository.updatePassword(user.id, passwordHash);

    // Marcar como primeiro login
    await user.update({ first_login: true });

    // Enviar via WhatsApp
    try {
      await WhatsAppService.sendTemporaryPassword(user.phone, user.full_name, tempPassword);
      logger.info(`[UserService] Senha resetada para usuário ${userId} e enviada via WhatsApp`);
    } catch (error) {
      logger.error(`[UserService] Falha ao enviar WhatsApp: ${error.message}`);
      throw new BadRequestError('Senha resetada mas falha ao enviar WhatsApp. Senha temporária: ' + tempPassword);
    }

    return {
      message: 'Senha resetada com sucesso. Nova senha enviada via WhatsApp.',
      phone: user.phone.slice(-4).padStart(user.phone.length, '*')
    };
  }

  /**
   * Buscar perfil próprio (usuário autenticado)
   */
  async getMyProfile(userId) {
    return this.userRepository.findProfileWithDetails(userId);
  }

  /**
   * Atualizar perfil próprio (usuário autenticado)
   */
  async updateMyProfile(userId, data) {
    // Campos permitidos para o próprio usuário alterar
    const allowedFields = [
      'full_name',
      'social_name',
      'phone',
      'emergency_contact',
      'emergency_phone',
      'address_street',
      'address_number',
      'address_complement',
      'address_neighborhood',
      'address_city',
      'address_state',
      'address_zipcode',
      'address_country'
    ];

    const filteredData = {};
    allowedFields.forEach(field => {
      if (data[field] !== undefined) {
        filteredData[field] = data[field];
      }
    });

    if (Object.keys(filteredData).length === 0) {
      throw new BadRequestError('Nenhum campo válido para atualizar');
    }

    return this.userRepository.update(userId, filteredData);
  }

  /**
   * Estatísticas de usuários
   */
  async getUserStats() {
    const [total, active, admins, managers, agents] = await Promise.all([
      models.User.count(),
      this.userRepository.countActive(),
      this.userRepository.countByRole('admin'),
      this.userRepository.countByRole('manager'),
      this.userRepository.countByRole('agent')
    ]);

    return {
      total,
      active,
      inactive: total - active,
      byRole: {
        admins,
        managers,
        agents
      }
    };
  }
}

export default new UserService(UserRepository, UserAuthRepository);
