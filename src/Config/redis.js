import Redis from 'ioredis';
import { logger } from './logger.js';

const redisConfig = {
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: parseInt(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  family: 4, // Força IPv4
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,

  // Retry strategy
  retryStrategy: (times) => {
    if (times > 10) {
      logger.error('[Redis] Max retries reached. Giving up.');
      return null; // Para de tentar
    }
    const delay = Math.min(times * 200, 5000); // Max 5s
    logger.warn(`[Redis] Retry attempt ${times} in ${delay}ms`);
    return delay;
  },

  // Reconnect on error
  reconnectOnError: (err) => {
    const targetError = 'READONLY';
    if (err.message.includes(targetError)) {
      logger.warn('[Redis] Reconnecting due to READONLY error');
      return true;
    }
    return false;
  }
};

// Criar instância Redis
const redis = new Redis(redisConfig);

// Event listeners
redis.on('connect', () => {
  logger.info('[Redis] Connected successfully');
});

redis.on('ready', () => {
  logger.info('[Redis] Ready to accept commands');
});

redis.on('error', (err) => {
  logger.error('[Redis] Connection error:', err.message);
});

redis.on('close', () => {
  logger.warn('[Redis] Connection closed');
});

redis.on('reconnecting', (delay) => {
  logger.warn(`[Redis] Reconnecting in ${delay}ms`);
});

redis.on('end', () => {
  logger.warn('[Redis] Connection ended');
});

// Função para verificar saúde do Redis
export const checkRedisHealth = async () => {
  try {
    const start = Date.now();
    const pong = await redis.ping();
    const latency = Date.now() - start;

    return {
      status: 'healthy',
      latency,
      response: pong
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      error: error.message
    };
  }
};

// Função para verificar se Redis está disponível
export const isRedisAvailable = async () => {
  try {
    await redis.ping();
    return true;
  } catch (error) {
    logger.error('[Redis] Unavailable:', error.message);
    return false;
  }
};

export default redis;
