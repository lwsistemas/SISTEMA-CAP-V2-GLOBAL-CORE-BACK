import { models } from '../database/index.js';
import { hashPassword } from '../utils/hash.js';
import { BadRequestError, NotFoundError } from '../exceptions/ApiError.js';
import WhatsAppService from './WhatsAppService.js';
import { logger } from '../Config/logger.js';
import crypto from 'crypto';

/**
 * Service para gerenciar primeiro acesso (público, sem autenticação)
 */
class FirstAccessService {
  /**
   * Normalizar CPF (remove tudo exceto números)
   */
  normalizeCPF(cpf) {
    return cpf.replace(/[^\d]/g, '');
  }

  /**
   * Normalizar telefone (remove tudo exceto números)
   */
  normalizePhone(phone) {
    if (!phone) return null;
    return phone.replace(/[^\d]/g, '');
  }

  /**
   * Gerar token de 6 dígitos
   */
  generateToken() {
    return crypto.randomInt(100000, 999999).toString();
  }

  /**
   * Validar dados pessoais e enviar token via WhatsApp
   * @param {string} fullName - Nome completo (informativo apenas)
   * @param {string} email - Email do usuário
   * @param {string} phone - Telefone (opcional)
   * @param {string} cpf - CPF do usuário
   */
  async validateAndSendToken(fullName, email, phone, cpf) {
    // 1. Normalizar dados
    const normalizedCPF = this.normalizeCPF(cpf);
    const normalizedPhone = phone ? this.normalizePhone(phone) : null;

    // 2. Validar formato email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new BadRequestError('Email inválido');
    }

    // 3. Validar formato CPF (11 dígitos)
    if (normalizedCPF.length !== 11) {
      throw new BadRequestError('CPF inválido');
    }

    // 4. Buscar usuário por email E cpf E first_login = true
    const user = await models.User.findOne({
      where: {
        email: email,
        cpf: normalizedCPF,
        first_login: true
      },
      include: [
        {
          model: models.UserAuth,
          as: 'auth',
          required: true
        }
      ]
    });

    if (!user) {
      throw new NotFoundError('Usuário não encontrado ou já realizou primeiro acesso. Verifique email e CPF.');
    }

    // 5. Validar telefone se fornecido (deve bater com o cadastrado)
    if (normalizedPhone && user.phone) {
      const userPhoneNormalized = this.normalizePhone(user.phone);
      if (normalizedPhone !== userPhoneNormalized) {
        throw new BadRequestError('Telefone não corresponde ao cadastrado');
      }
    }

    // 6. Gerar token de 6 dígitos
    const token = this.generateToken();
    const tokenExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutos

    // 7. Salvar token no user_auth
    await user.auth.update({
      first_access_token: token,
      first_access_token_expires: tokenExpires
    });

    // 8. Enviar token via WhatsApp
    if (!user.phone) {
      throw new BadRequestError('Usuário não possui telefone cadastrado. Contate o administrador.');
    }

    try {
      await WhatsAppService.sendVerificationCode(user.phone, token);
      logger.info(`[FirstAccessService] Token enviado via WhatsApp para ${user.phone} (User ID: ${user.id})`);
    } catch (error) {
      logger.error(`[FirstAccessService] Falha ao enviar WhatsApp: ${error.message}`);
      throw new BadRequestError('Falha ao enviar código via WhatsApp. Tente novamente.');
    }

    return {
      success: true,
      message: `Código de verificação enviado para o WhatsApp ${user.phone.slice(-4).padStart(user.phone.length, '*')}`,
      email: user.email
    };
  }

  /**
   * Trocar senha usando token do WhatsApp
   * @param {string} email - Email do usuário
   * @param {string} cpf - CPF do usuário
   * @param {string} token - Token de 6 dígitos
   * @param {string} newPassword - Nova senha
   */
  async changePasswordWithToken(email, cpf, token, newPassword) {
    // 1. Normalizar CPF
    const normalizedCPF = this.normalizeCPF(cpf);

    // 2. Validar formato CPF
    if (normalizedCPF.length !== 11) {
      throw new BadRequestError('CPF inválido');
    }

    // 3. Validar nova senha
    if (!newPassword || newPassword.length < 6) {
      throw new BadRequestError('Nova senha deve ter no mínimo 6 caracteres');
    }

    // 4. Buscar usuário
    const user = await models.User.findOne({
      where: {
        email: email,
        cpf: normalizedCPF,
        first_login: true
      },
      include: [
        {
          model: models.UserAuth,
          as: 'auth',
          required: true
        }
      ]
    });

    if (!user) {
      throw new NotFoundError('Usuário não encontrado ou já realizou primeiro acesso');
    }

    // 5. Verificar token
    if (!user.auth.first_access_token || !user.auth.first_access_token_expires) {
      throw new BadRequestError('Token não encontrado. Solicite um novo código.');
    }

    if (user.auth.first_access_token !== token) {
      throw new BadRequestError('Código inválido');
    }

    // 6. Verificar expiração
    if (new Date() > user.auth.first_access_token_expires) {
      throw new BadRequestError('Código expirado. Solicite um novo código.');
    }

    // 7. Hash da nova senha
    const newPasswordHash = await hashPassword(newPassword);

    // 8. Atualizar senha, limpar token e marcar first_login como false
    await user.auth.update({
      password_hash: newPasswordHash,
      first_access_token: null,
      first_access_token_expires: null
    });

    await user.update({
      first_login: false
    });

    logger.info(`[FirstAccessService] Usuário ${user.id} (${user.email}) completou primeiro acesso`);

    return {
      success: true,
      message: 'Senha alterada com sucesso! Você pode fazer login com sua nova senha.'
    };
  }
}

export default new FirstAccessService();
