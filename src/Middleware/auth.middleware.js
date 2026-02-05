import { UnauthorizedError, ForbiddenError } from '../exceptions/ApiError.js';
import { authConfig } from '../Config/auth.js';
import { logger } from '../Config/logger.js';

/**
 * Middleware de Autenticação
 *
 * Verifica se o usuário está autenticado através do JWT
 */
export const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedError('Token não fornecido');
    }

    const parts = authHeader.split(' ');

    if (parts.length !== 2) {
      throw new UnauthorizedError('Token malformatado');
    }

    const [scheme, token] = parts;

    if (!/^Bearer$/i.test(scheme)) {
      throw new UnauthorizedError('Token malformatado');
    }

    const decoded = authConfig.verifyToken(token);

    req.user = decoded;

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      next(new UnauthorizedError('Token inválido'));
    } else if (error.name === 'TokenExpiredError') {
      next(new UnauthorizedError('Token expirado'));
    } else {
      next(error);
    }
  }
};

/**
 * Middleware de Autorização por Permissions
 *
 * Verifica se o usuário possui uma das permissions necessárias
 * Suporta wildcard (*) para acesso total
 */
export const authorize = (...requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user) {
      throw new UnauthorizedError('Usuário não autenticado');
    }

    const userPermissions = req.user.permissions || [];

    // Se tem wildcard (*), tem acesso total
    if (userPermissions.includes('*')) {
      return next();
    }

    // Verifica se tem QUALQUER uma das permissions necessárias
    const hasPermission = requiredPermissions.some((permission) =>
      userPermissions.includes(permission)
    );

    if (!hasPermission) {
      logger.warn(
        `Acesso negado para usuário ${req.user.id} - Permissions requeridas: ${requiredPermissions.join(', ')} - Permissions do usuário: ${userPermissions.join(', ')}`
      );
      throw new ForbiddenError('Você não tem permissão para acessar este recurso');
    }

    next();
  };
};

/**
 * Middleware Opcional de Autenticação
 *
 * Tenta autenticar, mas não bloqueia se não houver token
 */
export const optionalAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader) {
      const [scheme, token] = authHeader.split(' ');

      if (/^Bearer$/i.test(scheme)) {
        const decoded = authConfig.verifyToken(token);
        req.user = decoded;
      }
    }
  } catch (error) {
    // Ignora erros de autenticação opcional
    logger.debug('Erro na autenticação opcional:', error.message);
  }

  next();
};
