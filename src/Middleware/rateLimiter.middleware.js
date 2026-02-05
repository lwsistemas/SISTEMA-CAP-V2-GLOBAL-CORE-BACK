import rateLimit from 'express-rate-limit';
import { config } from '../Config/env.js';

/**
 * Rate Limiter Geral
 */
export const rateLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: 'Muitas requisições deste IP. Tente novamente mais tarde.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      statusCode: 429,
      message: 'Muitas requisições deste IP. Tente novamente mais tarde.',
      requestId: req.context?.requestId,
    });
  },
});

/**
 * Rate Limiter para Login (mais restritivo)
 */
export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // 5 tentativas
  message: 'Muitas tentativas de login. Tente novamente em 15 minutos.',
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Não conta requisições bem-sucedidas
});

/**
 * Rate Limiter para APIs sensíveis
 */
export const strictRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 10, // 10 requisições por minuto
  message: 'Limite de requisições excedido. Tente novamente em instantes.',
});
