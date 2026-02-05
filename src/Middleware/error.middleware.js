import { logger } from '../Config/logger.js';
import { ApiError } from '../exceptions/ApiError.js';
import { isDevelopment } from '../Config/env.js';

/**
 * Middleware de Tratamento de Erros
 *
 * Captura todos os erros da aplicação e retorna resposta padronizada
 */
export const errorHandler = (err, req, res, next) => {
  // Se a resposta já foi enviada, apenas loga o erro
  if (res.headersSent) {
    logger.error('Erro após headers enviados:', {
      error: err,
      requestId: req.context?.requestId,
      userId: req.user?.id,
      url: req.originalUrl,
      method: req.method,
    });
    return next(err);
  }

  let { statusCode, message } = err;

  // Se não for um ApiError, trata como erro 500
  if (!(err instanceof ApiError)) {
    statusCode = err.statusCode || 500;
    message = err.message || 'Erro interno do servidor';
  }

  res.locals.errorMessage = message;

  const response = {
    statusCode,
    message,
    ...(isDevelopment && { stack: err.stack }),
    ...(req.context && { requestId: req.context.requestId }),
  };

  // Log do erro
  if (statusCode >= 500) {
    logger.error('Erro no servidor:', {
      error: err,
      requestId: req.context?.requestId,
      userId: req.user?.id,
      url: req.originalUrl,
      method: req.method,
    });
  } else if (isDevelopment) {
    logger.warn('Erro na requisição:', {
      statusCode,
      message,
      url: req.originalUrl,
    });
  }

  res.status(statusCode).json(response);
};

/**
 * Middleware para rotas não encontradas
 */
export const notFoundHandler = (req, res, next) => {
  const error = new ApiError(404, `Rota ${req.originalUrl} não encontrada`);
  next(error);
};
