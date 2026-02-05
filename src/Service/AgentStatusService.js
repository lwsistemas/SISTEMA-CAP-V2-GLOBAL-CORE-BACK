import RedisService from './RedisService.js';
import { logger } from '../Config/logger.js';

/**
 * AgentStatusService - Gerencia status dos agentes em tempo real
 *
 * ESTRUTURA NO REDIS:
 *
 * 1. HASH: agent:status:{agent_id}
 *    {
 *      status: 'available|busy|away|offline',
 *      current_call_id: '123' ou null,
 *      last_activity: '2026-02-04T01:00:00Z',
 *      metadata: '{"reason":"lunch"}' (JSON)
 *    }
 *    TTL: 10 minutos (se não atualizar, considera offline)
 *
 * 2. SET: agents:online
 *    ['1', '2', '5', '10'] - IDs dos agentes online
 *
 * 3. SET: agents:available
 *    ['1', '5'] - IDs dos agentes disponíveis (status=available)
 *
 * 4. SET: agents:team:{team_id}:online
 *    ['1', '2'] - Agentes online de um time específico
 */
class AgentStatusService {
  constructor() {
    this.STATUS_TTL = 600; // 10 minutos
    this.HEARTBEAT_INTERVAL = 60; // Atualizar a cada 60s
  }

  /**
   * Define status do agente
   * @param {Number} agentId
   * @param {String} status - 'available', 'busy', 'away', 'offline'
   * @param {Object} metadata - Dados adicionais
   */
  async setStatus(agentId, status, metadata = {}) {
    try {
      const validStatuses = ['available', 'busy', 'away', 'offline'];
      if (!validStatuses.includes(status)) {
        throw new Error(`Status inválido: ${status}`);
      }

      const key = `agent:status:${agentId}`;
      const now = new Date().toISOString();

      // 1. Atualiza HASH com dados do agente
      await RedisService.hset(key, {
        status,
        last_activity: now,
        metadata: JSON.stringify(metadata)
      });

      // 2. Define TTL (expira em 10min se não atualizar)
      await RedisService.expire(key, this.STATUS_TTL);

      // 3. Atualiza SETs de agentes online/disponíveis
      if (status === 'offline') {
        // Remove de todos os sets
        await RedisService.srem('agents:online', String(agentId));
        await RedisService.srem('agents:available', String(agentId));
      } else {
        // Adiciona em online
        await RedisService.sadd('agents:online', String(agentId));

        // Adiciona/remove de available
        if (status === 'available') {
          await RedisService.sadd('agents:available', String(agentId));
        } else {
          await RedisService.srem('agents:available', String(agentId));
        }
      }

      // 4. Publica evento (para WebSocket)
      await RedisService.publish('agent:status:change', {
        agent_id: agentId,
        status,
        timestamp: now
      });

      logger.info(`[AgentStatus] Agente ${agentId} → ${status}`);

      return {
        agent_id: agentId,
        status,
        last_activity: now
      };
    } catch (error) {
      logger.error('[AgentStatus] Erro ao definir status:', error);
      throw error;
    }
  }

  /**
   * Obtém status do agente
   */
  async getStatus(agentId) {
    try {
      const key = `agent:status:${agentId}`;
      const data = await RedisService.hgetall(key);

      if (!data) {
        return {
          agent_id: agentId,
          status: 'offline',
          last_activity: null
        };
      }

      return {
        agent_id: agentId,
        status: data.status,
        current_call_id: data.current_call_id || null,
        last_activity: data.last_activity,
        metadata: data.metadata ? JSON.parse(data.metadata) : {}
      };
    } catch (error) {
      logger.error('[AgentStatus] Erro ao obter status:', error);
      return {
        agent_id: agentId,
        status: 'offline',
        last_activity: null
      };
    }
  }

  /**
   * Obtém status de múltiplos agentes
   */
  async getMultipleStatus(agentIds) {
    try {
      const statuses = await Promise.all(
        agentIds.map(id => this.getStatus(id))
      );
      return statuses;
    } catch (error) {
      logger.error('[AgentStatus] Erro ao obter múltiplos status:', error);
      return [];
    }
  }

  /**
   * Lista agentes online
   */
  async getOnlineAgents() {
    try {
      const agentIds = await RedisService.smembers('agents:online');
      return agentIds.map(id => parseInt(id));
    } catch (error) {
      logger.error('[AgentStatus] Erro ao listar online:', error);
      return [];
    }
  }

  /**
   * Lista agentes disponíveis (status=available)
   */
  async getAvailableAgents() {
    try {
      const agentIds = await RedisService.smembers('agents:available');
      return agentIds.map(id => parseInt(id));
    } catch (error) {
      logger.error('[AgentStatus] Erro ao listar disponíveis:', error);
      return [];
    }
  }

  /**
   * Verifica se agente está disponível
   */
  async isAvailable(agentId) {
    try {
      return await RedisService.sismember('agents:available', String(agentId));
    } catch (error) {
      return false;
    }
  }

  /**
   * Define agente em chamada
   */
  async startCall(agentId, callId) {
    try {
      const key = `agent:status:${agentId}`;

      await RedisService.hset(key, {
        status: 'busy',
        current_call_id: callId,
        last_activity: new Date().toISOString()
      });

      await RedisService.expire(key, this.STATUS_TTL);
      await RedisService.srem('agents:available', String(agentId));

      await RedisService.publish('agent:call:start', {
        agent_id: agentId,
        call_id: callId,
        timestamp: new Date().toISOString()
      });

      logger.info(`[AgentStatus] Agente ${agentId} iniciou chamada ${callId}`);

      return true;
    } catch (error) {
      logger.error('[AgentStatus] Erro ao iniciar chamada:', error);
      return false;
    }
  }

  /**
   * Finaliza chamada do agente
   */
  async endCall(agentId) {
    try {
      const key = `agent:status:${agentId}`;

      await RedisService.hset(key, {
        status: 'available',
        current_call_id: null,
        last_activity: new Date().toISOString()
      });

      await RedisService.expire(key, this.STATUS_TTL);
      await RedisService.sadd('agents:available', String(agentId));

      await RedisService.publish('agent:call:end', {
        agent_id: agentId,
        timestamp: new Date().toISOString()
      });

      logger.info(`[AgentStatus] Agente ${agentId} finalizou chamada`);

      return true;
    } catch (error) {
      logger.error('[AgentStatus] Erro ao finalizar chamada:', error);
      return false;
    }
  }

  /**
   * Heartbeat - Agente envia periodicamente para mostrar que está vivo
   */
  async heartbeat(agentId) {
    try {
      const key = `agent:status:${agentId}`;
      const exists = await RedisService.exists(key);

      if (!exists) {
        // Primeira vez, define como available
        return await this.setStatus(agentId, 'available');
      }

      // Apenas atualiza last_activity e renova TTL
      await RedisService.hset(key, {
        last_activity: new Date().toISOString()
      });

      await RedisService.expire(key, this.STATUS_TTL);

      return { agent_id: agentId, heartbeat: 'ok' };
    } catch (error) {
      logger.error('[AgentStatus] Erro no heartbeat:', error);
      return { agent_id: agentId, heartbeat: 'error' };
    }
  }

  /**
   * Limpa agentes offline (expirados)
   */
  async cleanupOfflineAgents() {
    try {
      const onlineAgents = await this.getOnlineAgents();

      for (const agentId of onlineAgents) {
        const key = `agent:status:${agentId}`;
        const exists = await RedisService.exists(key);

        if (!exists) {
          // TTL expirou, remover dos sets
          await RedisService.srem('agents:online', String(agentId));
          await RedisService.srem('agents:available', String(agentId));

          logger.info(`[AgentStatus] Agente ${agentId} removido (TTL expirado)`);
        }
      }

      return { cleaned: true };
    } catch (error) {
      logger.error('[AgentStatus] Erro no cleanup:', error);
      return { cleaned: false };
    }
  }

  /**
   * Estatísticas gerais
   */
  async getStats() {
    try {
      const onlineAgents = await this.getOnlineAgents();
      const availableAgents = await this.getAvailableAgents();

      // Conta por status
      const statuses = await Promise.all(
        onlineAgents.map(id => this.getStatus(id))
      );

      const byStatus = {
        available: 0,
        busy: 0,
        away: 0
      };

      statuses.forEach(s => {
        if (byStatus[s.status] !== undefined) {
          byStatus[s.status]++;
        }
      });

      return {
        total_online: onlineAgents.length,
        total_available: availableAgents.length,
        by_status: byStatus
      };
    } catch (error) {
      logger.error('[AgentStatus] Erro ao obter stats:', error);
      return {
        total_online: 0,
        total_available: 0,
        by_status: { available: 0, busy: 0, away: 0 }
      };
    }
  }
}

export default new AgentStatusService();
