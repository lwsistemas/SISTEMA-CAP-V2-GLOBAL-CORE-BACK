import UserRepository from '../Repositories/UserRepository.js';
import UserAuthRepository from '../Repositories/UserAuthRepository.js';
import { UnauthorizedError, ConflictError, ValidationError } from '../exceptions/ApiError.js';
import { hashPassword, comparePassword } from '../utils/hash.js';
import { authConfig } from '../Config/auth.js';
import { isEmail, isCPF } from '../utils/validators.js';
// import NotificationEngine from '../Engine/NotificationEngine.js'; // TODO: Implementar

export class AuthService {
  constructor(userRepository, userAuthRepository) {
    this.userRepository = userRepository;
    this.userAuthRepository = userAuthRepository;
  }

  async login(email, password) {
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Credenciais inválidas');
    }

    const isBlocked = await this.userAuthRepository.isBlocked(user.id);
    if (isBlocked) {
      throw new UnauthorizedError('Usuário bloqueado temporariamente. Tente novamente em 30 minutos.');
    }

    const auth = await this.userAuthRepository.findByUserId(user.id);
    const isValidPassword = await comparePassword(password, auth.password_hash);

    if (!isValidPassword) {
      await this.userAuthRepository.incrementLoginAttempts(user.id);
      throw new UnauthorizedError('Credenciais inválidas');
    }

    await this.userAuthRepository.updateLastLogin(user.id);

    // Extrair permissions de todas as roles do usuário
    const allPermissions = user.roles.flatMap(role => {
      try {
        return typeof role.permissions === 'string'
          ? JSON.parse(role.permissions)
          : role.permissions;
      } catch (e) {
        return [];
      }
    });

    // Remove duplicatas
    const uniquePermissions = [...new Set(allPermissions)];

    const payload = {
      id: user.id,
      email: user.email,
      roles: user.roles.map(r => r.slug),
      permissions: uniquePermissions,
      first_login: user.first_login
    };

    const token = authConfig.generateToken(payload);
    const refreshToken = authConfig.generateRefreshToken({ id: user.id });

    await this.userAuthRepository.updateRefreshToken(user.id, refreshToken);

    return {
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        roles: user.roles,
        first_login: user.first_login
      },
      token,
      refreshToken,
    };
  }

  async register(userData) {
    if (!isEmail(userData.email)) {
      throw new ValidationError('Email inválido');
    }

    if (!isCPF(userData.cpf)) {
      throw new ValidationError('CPF inválido');
    }

    const existingUser = await this.userRepository.findByEmail(userData.email);
    if (existingUser) {
      throw new ConflictError('Email já cadastrado');
    }

    const existingCPF = await this.userRepository.findByCPF(userData.cpf);
    if (existingCPF) {
      throw new ConflictError('CPF já cadastrado');
    }

    const user = await this.userRepository.create({
      full_name: userData.full_name,
      email: userData.email,
      cpf: userData.cpf,
      phone: userData.phone,
      status: 'active',
    });

    const passwordHash = await hashPassword(userData.password);
    await this.userAuthRepository.create({
      user_id: user.id,
      password_hash: passwordHash,
    });

    // TODO: Enviar email de boas-vindas
    // await NotificationEngine.sendWelcomeEmail(user);

    return this.login(userData.email, userData.password);
  }

  async refreshToken(refreshToken) {
    try {
      const decoded = authConfig.verifyToken(refreshToken);
      const user = await this.userRepository.findById(decoded.id);
      const auth = await this.userAuthRepository.findByUserId(user.id);

      if (auth.refresh_token !== refreshToken) {
        throw new UnauthorizedError('Refresh token inválido');
      }

      // Extrair permissions de todas as roles do usuário
      const allPermissions = user.roles.flatMap(role => {
        try {
          return typeof role.permissions === 'string'
            ? JSON.parse(role.permissions)
            : role.permissions;
        } catch (e) {
          return [];
        }
      });

      // Remove duplicatas
      const uniquePermissions = [...new Set(allPermissions)];

      const payload = {
        id: user.id,
        email: user.email,
        roles: user.roles.map(r => r.slug),
        permissions: uniquePermissions,
      };

      const token = authConfig.generateToken(payload);

      return { token };
    } catch (error) {
      throw new UnauthorizedError('Refresh token inválido ou expirado');
    }
  }

  async logout(userId) {
    await this.userAuthRepository.updateRefreshToken(userId, null);
    return { message: 'Logout realizado com sucesso' };
  }

  async forgotPassword(email) {
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      return { message: 'Se o email existir, você receberá instruções para recuperar sua senha' };
    }

    return { message: 'Se o email existir, você receberá instruções para recuperar sua senha' };
  }

  async resetPassword(token, newPassword) {
    throw new Error('Not implemented');
  }

  async getMe(userId) {
    return this.userRepository.findById(userId);
  }
}

export default new AuthService(UserRepository, UserAuthRepository);
