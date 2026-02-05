import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../dto/ApiResponse.js';
import { config } from '../Config/env.js';
import HealthCheckService from '../Service/HealthCheckService.js';

const router = Router();

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check completo do sistema
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Sistema operacional (todos os serviços healthy)
 *       503:
 *         description: Sistema degradado ou unhealthy
 */
router.get('/health', asyncHandler(async (req, res) => {
  const health = await HealthCheckService.getSystemHealth();

  const statusCode = health.status === 'healthy' ? 200 : 503;

  return res.status(statusCode).json({
    success: true,
    message: `Sistema ${health.status}`,
    data: health,
  });
}));

/**
 * @swagger
 * /health/simple:
 *   get:
 *     summary: Health check simplificado (para load balancers)
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Sistema OK
 *       503:
 *         description: Sistema com erro
 */
router.get('/health/simple', asyncHandler(async (req, res) => {
  const health = await HealthCheckService.getSimpleHealth();

  const statusCode = health.status === 'ok' ? 200 : 503;

  return res.status(statusCode).json(health);
}));

/**
 * @swagger
 * /health/ready:
 *   get:
 *     summary: Readiness check (verifica se pode receber tráfego)
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Sistema pronto para receber requisições
 *       503:
 *         description: Sistema não está pronto
 */
router.get('/health/ready', asyncHandler(async (req, res) => {
  const isReady = await HealthCheckService.isReady();

  const statusCode = isReady ? 200 : 503;

  return res.status(statusCode).json({
    status: isReady ? 'ready' : 'not_ready',
  });
}));

/**
 * @swagger
 * /health/live:
 *   get:
 *     summary: Liveness check (verifica se processo está vivo)
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Processo está vivo
 *       503:
 *         description: Processo não responde
 */
router.get('/health/live', asyncHandler(async (req, res) => {
  const isAlive = await HealthCheckService.isAlive();

  const statusCode = isAlive ? 200 : 503;

  return res.status(statusCode).json({
    status: isAlive ? 'alive' : 'dead',
  });
}));

/**
 * @swagger
 * /health/queues:
 *   get:
 *     summary: Estatísticas das filas (Engines)
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Estatísticas das filas
 */
router.get('/health/queues', asyncHandler(async (req, res) => {
  const stats = await HealthCheckService.getQueueStats();

  return res.status(200).json({
    success: true,
    message: 'Estatísticas das filas',
    data: stats,
  });
}));

export default router;
