import { checkRedisHealth } from '../Config/redis.js';
import { sequelize } from '../database/index.js';
import { logger } from '../Config/logger.js';
// import LeadDistributionEngine from '../Engine/LeadDistributionEngine.js'; // TODO: Implementar

/**
 * HealthCheckService - Monitora saúde de todos os serviços
 *
 * Verifica:
 * - MySQL
 * - Redis
 * - Engines/Queues
 * - Dependências externas
 */
class HealthCheckService {
  /**
   * Health check completo do sistema
   */
  async getSystemHealth() {
    const startTime = Date.now();

    const [mysql, redis, queues] = await Promise.allSettled([
      this.checkMySQL(),
      this.checkRedis(),
      this.checkQueues(),
    ]);

    const status = this.calculateOverallStatus([mysql, redis, queues]);

    return {
      status,
      timestamp: new Date().toISOString(),
      responseTime: Date.now() - startTime,
      services: {
        mysql: mysql.status === 'fulfilled' ? mysql.value : { status: 'error', error: mysql.reason?.message },
        redis: redis.status === 'fulfilled' ? redis.value : { status: 'error', error: redis.reason?.message },
        queues: queues.status === 'fulfilled' ? queues.value : { status: 'error', error: queues.reason?.message },
      },
      metadata: {
        nodeEnv: process.env.NODE_ENV || 'development',
        nodeVersion: process.version,
        platform: process.platform,
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage(),
      },
    };
  }

  /**
   * Calcular status geral baseado nos serviços
   * Redis é OPCIONAL - sistema funciona sem ele (com fallbacks)
   * MySQL é CRÍTICO - sistema não funciona sem ele
   */
  calculateOverallStatus(results) {
    const [mysql, redis, queues] = results;

    // MySQL é crítico - se falhar, sistema está unhealthy
    const mysqlHealthy = mysql.status === 'fulfilled' && mysql.value?.status === 'healthy';
    if (!mysqlHealthy) return 'unhealthy';

    // Queues críticas - se falhar, sistema está unhealthy
    const queuesHealthy = queues.status === 'fulfilled' && queues.value?.status === 'healthy';
    if (!queuesHealthy) return 'unhealthy';

    // Redis é opcional - se falhar, sistema fica "degraded" mas funcional
    const redisHealthy = redis.status === 'fulfilled' && redis.value?.status === 'healthy';
    if (!redisHealthy) return 'degraded';

    // Tudo ok
    return 'healthy';
  }

  /**
   * Verificar MySQL
   */
  async checkMySQL() {
    try {
      const start = Date.now();
      await sequelize.authenticate();
      const latency = Date.now() - start;

      // Query simples para testar performance
      const [results] = await sequelize.query('SELECT 1 as health');

      return {
        status: 'healthy',
        latency,
        database: sequelize.config.database,
        host: sequelize.config.host,
        dialect: sequelize.config.dialect,
      };
    } catch (error) {
      logger.error('[HealthCheck] MySQL error:', error.message);

      return {
        status: 'unhealthy',
        error: error.message,
        code: error.original?.code || null,
      };
    }
  }

  /**
   * Verificar Redis
   */
  async checkRedis() {
    try {
      const health = await checkRedisHealth();

      return {
        status: health.status === 'healthy' ? 'healthy' : 'unhealthy',
        latency: health.latency,
        response: health.response,
        error: health.error || null,
      };
    } catch (error) {
      logger.error('[HealthCheck] Redis error:', error.message);

      return {
        status: 'unhealthy',
        error: error.message,
      };
    }
  }

  /**
   * Verificar Filas (Engines)
   */
  async checkQueues() {
    try {
      // const leadDistributionHealth = await LeadDistributionEngine.getHealth();

      return {
        status: 'healthy',
        queues: {
          // leadDistribution: leadDistributionHealth,
        },
      };
    } catch (error) {
      logger.error('[HealthCheck] Queues error:', error.message);

      return {
        status: 'unhealthy',
        error: error.message,
      };
    }
  }

  /**
   * Health check simplificado (para load balancers)
   */
  async getSimpleHealth() {
    try {
      await sequelize.authenticate();
      return { status: 'ok' };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  }

  /**
   * Estatísticas de jobs das filas
   */
  async getQueueStats() {
    try {
      // const leadDistributionHealth = await LeadDistributionEngine.getHealth();

      return {
        // leadDistribution: leadDistributionHealth,
      };
    } catch (error) {
      logger.error('[HealthCheck] Error getting queue stats:', error);
      throw error;
    }
  }

  /**
   * Verificar se sistema está pronto para receber tráfego
   */
  async isReady() {
    try {
      const health = await this.getSystemHealth();

      // Sistema pronto se MySQL está OK (mínimo para funcionar)
      return health.services.mysql.status === 'healthy';
    } catch (error) {
      logger.error('[HealthCheck] Readiness check failed:', error);
      return false;
    }
  }

  /**
   * Verificar se sistema está vivo (liveness)
   */
  async isAlive() {
    try {
      // Se consegue executar código, está vivo
      return true;
    } catch (error) {
      logger.error('[HealthCheck] Liveness check failed:', error);
      return false;
    }
  }
}

export default new HealthCheckService();
