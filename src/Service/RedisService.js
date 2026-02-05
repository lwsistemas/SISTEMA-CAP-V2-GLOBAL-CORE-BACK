import Redis from 'ioredis';
import { config } from '../Config/env.js';
import { logger } from '../Config/logger.js';

/**
 * RedisService - Gerenciador central do Redis
 *
 * O que é Redis?
 * - Banco de dados em MEMÓRIA (super rápido!)
 * - Armazena chave-valor (tipo um JSON gigante)
 * - Perfeito para: cache, sessões, filas, pub/sub
 *
 * Estruturas usadas neste projeto:
 * - HASH: Para status dos agentes (múltiplos campos)
 * - SET: Para lista de agentes online
 * - STRING com TTL: Para locks temporários
 */
class RedisService {
  constructor() {
    this.client = null;
    this.pubClient = null;
    this.subClient = null;
    this.isConnected = false;
  }

  /**
   * Conecta ao Redis
   */
  async connect() {
    try {
      // Configuração base do Redis
      const redisConfig = {
        host: config.redis?.host || 'localhost',
        port: config.redis?.port || 6379,
        password: config.redis?.password || undefined,
        family: 4, // Força IPv4 (evita ::1)
        lazyConnect: false,
        enableOfflineQueue: false,
        retryStrategy(times) {
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
        maxRetriesPerRequest: 3,
        connectTimeout: 10000
      };

      logger.info(`🔌 Tentando conectar Redis em ${redisConfig.host}:${redisConfig.port}`);

      // Cliente principal (comandos gerais)
      this.client = new Redis(redisConfig);

      // Cliente Pub (para publicar eventos)
      this.pubClient = new Redis(redisConfig);

      // Cliente Sub (para receber eventos)
      this.subClient = new Redis(redisConfig);

      // Event listeners
      this.client.on('connect', () => {
        this.isConnected = true;
        logger.info('✅ Redis conectado com sucesso');
      });

      this.client.on('error', (err) => {
        this.isConnected = false;
        logger.error('❌ Erro no Redis:', err.message);
      });

      this.client.on('close', () => {
        this.isConnected = false;
        logger.warn('⚠️ Conexão Redis fechada');
      });

      // Testa conexão
      await this.client.ping();
      logger.info('🔌 Redis PING: PONG');

      return true;
    } catch (error) {
      logger.error('❌ Falha ao conectar Redis:', error.message);
      logger.warn('⚠️ Sistema continuará sem Redis (modo degradado)');
      return false;
    }
  }

  /**
   * Desconecta do Redis
   */
  async disconnect() {
    try {
      if (this.client) await this.client.quit();
      if (this.pubClient) await this.pubClient.quit();
      if (this.subClient) await this.subClient.quit();
      logger.info('👋 Redis desconectado');
    } catch (error) {
      logger.error('Erro ao desconectar Redis:', error);
    }
  }

  /**
   * Verifica se está conectado
   */
  isReady() {
    return this.isConnected && this.client?.status === 'ready';
  }

  // ============================================
  // MÉTODOS STRING (Chave-Valor Simples)
  // ============================================

  /**
   * SET - Define valor
   * @example await redis.set('user:1:name', 'João')
   */
  async set(key, value, ttl = null) {
    if (!this.isReady()) return null;
    try {
      const stringValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
      if (ttl) {
        return await this.client.setex(key, ttl, stringValue);
      }
      return await this.client.set(key, stringValue);
    } catch (error) {
      logger.error(`Redis SET error for key ${key}:`, error);
      return null;
    }
  }

  /**
   * GET - Obtém valor
   * @example await redis.get('user:1:name') // 'João'
   */
  async get(key) {
    if (!this.isReady()) return null;
    try {
      const value = await this.client.get(key);
      if (!value) return null;

      // Tenta parsear JSON
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    } catch (error) {
      logger.error(`Redis GET error for key ${key}:`, error);
      return null;
    }
  }

  /**
   * DEL - Deleta chave(s)
   */
  async del(...keys) {
    if (!this.isReady()) return 0;
    try {
      return await this.client.del(...keys);
    } catch (error) {
      logger.error('Redis DEL error:', error);
      return 0;
    }
  }

  /**
   * EXISTS - Verifica se existe
   */
  async exists(key) {
    if (!this.isReady()) return false;
    try {
      return (await this.client.exists(key)) === 1;
    } catch (error) {
      return false;
    }
  }

  /**
   * EXPIRE - Define TTL (tempo de vida)
   * @example await redis.expire('session:abc', 3600) // Expira em 1h
   */
  async expire(key, seconds) {
    if (!this.isReady()) return false;
    try {
      return (await this.client.expire(key, seconds)) === 1;
    } catch (error) {
      return false;
    }
  }

  // ============================================
  // MÉTODOS HASH (Objeto com múltiplos campos)
  // ============================================

  /**
   * HSET - Define campo(s) em hash
   * @example await redis.hset('agent:1', { status: 'available', call_id: null })
   */
  async hset(key, field, value) {
    if (!this.isReady()) return null;
    try {
      if (typeof field === 'object') {
        // Múltiplos campos
        const flatObj = {};
        for (const [k, v] of Object.entries(field)) {
          flatObj[k] = typeof v === 'object' ? JSON.stringify(v) : String(v);
        }
        return await this.client.hset(key, flatObj);
      } else {
        // Campo único
        const stringValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
        return await this.client.hset(key, field, stringValue);
      }
    } catch (error) {
      logger.error(`Redis HSET error for key ${key}:`, error);
      return null;
    }
  }

  /**
   * HGET - Obtém campo de hash
   * @example await redis.hget('agent:1', 'status') // 'available'
   */
  async hget(key, field) {
    if (!this.isReady()) return null;
    try {
      const value = await this.client.hget(key, field);
      if (!value) return null;

      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    } catch (error) {
      logger.error(`Redis HGET error for key ${key}:`, error);
      return null;
    }
  }

  /**
   * HGETALL - Obtém todos campos do hash
   * @example await redis.hgetall('agent:1') // { status: 'available', call_id: null }
   */
  async hgetall(key) {
    if (!this.isReady()) return null;
    try {
      const hash = await this.client.hgetall(key);
      if (!hash || Object.keys(hash).length === 0) return null;

      // Tenta parsear JSONs
      const parsed = {};
      for (const [k, v] of Object.entries(hash)) {
        try {
          parsed[k] = JSON.parse(v);
        } catch {
          parsed[k] = v;
        }
      }
      return parsed;
    } catch (error) {
      logger.error(`Redis HGETALL error for key ${key}:`, error);
      return null;
    }
  }

  /**
   * HDEL - Deleta campo(s) do hash
   */
  async hdel(key, ...fields) {
    if (!this.isReady()) return 0;
    try {
      return await this.client.hdel(key, ...fields);
    } catch (error) {
      return 0;
    }
  }

  // ============================================
  // MÉTODOS SET (Lista única - sem duplicatas)
  // ============================================

  /**
   * SADD - Adiciona membro(s) ao set
   * @example await redis.sadd('online:agents', '1', '2', '3')
   */
  async sadd(key, ...members) {
    if (!this.isReady()) return 0;
    try {
      return await this.client.sadd(key, ...members);
    } catch (error) {
      return 0;
    }
  }

  /**
   * SREM - Remove membro(s) do set
   */
  async srem(key, ...members) {
    if (!this.isReady()) return 0;
    try {
      return await this.client.srem(key, ...members);
    } catch (error) {
      return 0;
    }
  }

  /**
   * SMEMBERS - Lista todos membros do set
   * @example await redis.smembers('online:agents') // ['1', '2', '3']
   */
  async smembers(key) {
    if (!this.isReady()) return [];
    try {
      return await this.client.smembers(key);
    } catch (error) {
      return [];
    }
  }

  /**
   * SISMEMBER - Verifica se membro está no set
   */
  async sismember(key, member) {
    if (!this.isReady()) return false;
    try {
      return (await this.client.sismember(key, member)) === 1;
    } catch (error) {
      return false;
    }
  }

  // ============================================
  // PUB/SUB (Publicar/Subscrever eventos)
  // ============================================

  /**
   * PUBLISH - Publica mensagem em canal
   * @example await redis.publish('agent:status', { agent_id: 1, status: 'available' })
   */
  async publish(channel, message) {
    if (!this.isReady()) return 0;
    try {
      const stringMessage = typeof message === 'object' ? JSON.stringify(message) : String(message);
      return await this.pubClient.publish(channel, stringMessage);
    } catch (error) {
      logger.error(`Redis PUBLISH error for channel ${channel}:`, error);
      return 0;
    }
  }

  /**
   * SUBSCRIBE - Subscreve a canal
   * @example redis.subscribe('agent:status', (message) => console.log(message))
   */
  async subscribe(channel, callback) {
    if (!this.isReady()) return;
    try {
      await this.subClient.subscribe(channel);
      this.subClient.on('message', (ch, msg) => {
        if (ch === channel) {
          try {
            const parsed = JSON.parse(msg);
            callback(parsed);
          } catch {
            callback(msg);
          }
        }
      });
    } catch (error) {
      logger.error(`Redis SUBSCRIBE error for channel ${channel}:`, error);
    }
  }

  /**
   * Obtém cliente principal (para comandos avançados)
   */
  getClient() {
    return this.client;
  }
}

export default new RedisService();
