import UserAuth from '../Model/UserAuthModel.js';
import { NotFoundError } from '../exceptions/ApiError.js';

export class UserAuthRepository {
  async findByUserId(userId) {
    const auth = await UserAuth.findOne({
      where: { user_id: userId },
    });

    if (!auth) {
      throw new NotFoundError('Autenticação não encontrada');
    }

    return auth;
  }

  async create(authData) {
    return UserAuth.create(authData);
  }

  async updatePassword(userId, passwordHash) {
    const auth = await this.findByUserId(userId);
    return auth.update({ password_hash: passwordHash });
  }

  async updateRefreshToken(userId, refreshToken) {
    const auth = await this.findByUserId(userId);
    return auth.update({ refresh_token: refreshToken });
  }

  async updateLastLogin(userId) {
    const auth = await this.findByUserId(userId);
    return auth.update({
      last_login: new Date(),
      login_attempts: 0,
    });
  }

  async incrementLoginAttempts(userId) {
    const auth = await this.findByUserId(userId);
    const loginAttempts = auth.login_attempts + 1;

    // Bloquear após 5 tentativas
    const updates = { login_attempts: loginAttempts };
    if (loginAttempts >= 5) {
      updates.blocked_until = new Date(Date.now() + 30 * 60 * 1000); // 30 minutos
    }

    return auth.update(updates);
  }

  async resetLoginAttempts(userId) {
    const auth = await this.findByUserId(userId);
    return auth.update({
      login_attempts: 0,
      blocked_until: null,
    });
  }

  async isBlocked(userId) {
    const auth = await this.findByUserId(userId);

    if (!auth.blocked_until) {
      return false;
    }

    if (new Date() > auth.blocked_until) {
      await this.resetLoginAttempts(userId);
      return false;
    }

    return true;
  }
}

export default new UserAuthRepository();
