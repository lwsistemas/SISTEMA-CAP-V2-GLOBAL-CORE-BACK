import morgan from 'morgan';
import { logger } from '../Config/logger.js';

/**
 * Stream para integrar Morgan com Winston
 */
const stream = {
  write: (message) => logger.http(message.trim()),
};

/**
 * Middleware de Logging de Requisições
 */
export const requestLogger = morgan(
  ':method :url :status :res[content-length] - :response-time ms - :remote-addr',
  { stream }
);

/**
 * Middleware para adicionar request ID no logger
 */
export const enrichLogger = (req, res, next) => {
  if (req.context) {
    logger.defaultMeta = {
      requestId: req.context.requestId,
      userId: req.context.userId,
    };
  }

  next();
};
