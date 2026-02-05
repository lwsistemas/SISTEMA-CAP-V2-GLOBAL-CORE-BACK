import { v4 as uuidv4 } from 'uuid';

/**
 * Request Context
 *
 * Armazena informações contextuais de cada requisição para
 * rastreabilidade, auditoria e debugging.
 */
export class RequestContext {
  constructor(req) {
    this.requestId = uuidv4();
    this.userId = req.user?.id || null;
    this.userEmail = req.user?.email || null;
    this.ip = req.ip || req.connection.remoteAddress;
    this.userAgent = req.get('user-agent') || '';
    this.method = req.method;
    this.url = req.originalUrl;
    this.timestamp = new Date();
    this.metadata = {};
  }

  addMetadata(key, value) {
    this.metadata[key] = value;
  }

  toJSON() {
    return {
      requestId: this.requestId,
      userId: this.userId,
      userEmail: this.userEmail,
      ip: this.ip,
      userAgent: this.userAgent,
      method: this.method,
      url: this.url,
      timestamp: this.timestamp,
      metadata: this.metadata,
    };
  }
}

/**
 * Middleware para criar contexto de requisição
 */
export const requestContextMiddleware = (req, res, next) => {
  req.context = new RequestContext(req);

  // Adicionar request ID nos headers de resposta
  res.setHeader('X-Request-ID', req.context.requestId);

  next();
};
