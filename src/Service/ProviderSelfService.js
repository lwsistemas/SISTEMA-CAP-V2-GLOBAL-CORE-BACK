/**
 * ProviderSelfService
 *
 * 🎯 RESPONSABILIDADE: Orquestrador do sistema de Provider Self-Service
 *
 * ✅ PODE:
 * - Validar regras de negócio
 * - Buscar dados via Repository
 * - Chamar Engine para lógica pura
 * - Persistir resultados
 * - Enviar para fila (Bull)
 * - Fazer logging
 *
 * ❌ NÃO PODE:
 * - Ter algoritmos complexos (usar Engine)
 * - Escrever SQL direto (usar Repository)
 * - Acessar req/res (isso é do Controller)
 *
 * 📚 Referência: ARCHITECTURE-CLEAN-PATTERN.md
 */

import { models } from '../database/index.js';
import FormulaEngine from '../Engine/FormulaEngine.js';
import ProviderDispatchEngine from '../Engine/ProviderDispatchEngine.js';
import { NotFoundError, ValidationError, ConflictError } from '../exceptions/ApiError.js';
import { logger } from '../Config/logger.js';
import axios from 'axios';

class ProviderSelfService {
  // ==================== INTEGRATIONS ====================

  /**
   * Criar integração
   */
  async createIntegration(data, brandId) {
    // 1. Validações
    if (!data.name || !data.endpoint) {
      throw new ValidationError('name and endpoint are required');
    }

    // 2. Verifica duplicidade de nome
    const existing = await models.ProviderIntegration.findOne({
      where: { brand_id: brandId, name: data.name }
    });

    if (existing) {
      throw new ConflictError(`Integration '${data.name}' already exists`);
    }

    // 3. Cria integração
    const integration = await models.ProviderIntegration.create({
      ...data,
      brand_id: brandId
    });

    logger.info(`[ProviderService] Integration ${integration.id} created for brand ${brandId}`);

    return integration;
  }

  /**
   * Listar integrações da marca
   */
  async listIntegrations(brandId, filters = {}) {
    const where = { brand_id: brandId };

    if (filters.active !== undefined) {
      where.active = filters.active;
    }

    const integrations = await models.ProviderIntegration.findAll({
      where,
      order: [['created_at', 'DESC']],
      include: [
        {
          model: models.ProviderFormula,
          as: 'formulas',
          where: { active: true },
          required: false
        }
      ]
    });

    return integrations;
  }

  /**
   * Buscar integração por ID
   */
  async getIntegrationById(integrationId, brandId) {
    const integration = await models.ProviderIntegration.findOne({
      where: { id: integrationId, brand_id: brandId },
      include: [
        {
          model: models.ProviderFormula,
          as: 'formulas',
          order: [['version', 'DESC']]
        }
      ]
    });

    if (!integration) {
      throw new NotFoundError('Integration not found');
    }

    return integration;
  }

  /**
   * Atualizar integração
   */
  async updateIntegration(integrationId, brandId, data) {
    const integration = await this.getIntegrationById(integrationId, brandId);

    await integration.update(data);

    logger.info(`[ProviderService] Integration ${integrationId} updated`);

    return integration;
  }

  /**
   * Deletar integração
   */
  async deleteIntegration(integrationId, brandId) {
    const integration = await this.getIntegrationById(integrationId, brandId);

    await integration.destroy();

    logger.info(`[ProviderService] Integration ${integrationId} deleted`);
  }

  /**
   * Testar integração (dry-run)
   */
  async testIntegration(integrationId, brandId, sampleData) {
    // 1. Busca integração
    const integration = await this.getIntegrationById(integrationId, brandId);

    // 2. Busca fórmula ativa
    const formula = await models.ProviderFormula.findOne({
      where: { provider_id: integrationId, active: true }
    });

    if (!formula) {
      throw new NotFoundError('No active formula found for this integration');
    }

    // 3. Usa FormulaEngine para construir payload
    const testResult = FormulaEngine.testFormula(formula, sampleData);

    if (!testResult.success) {
      return {
        success: false,
        error: testResult.error
      };
    }

    // 4. Simula request (sem enviar de verdade)
    return {
      success: true,
      integration: {
        id: integration.id,
        name: integration.name,
        endpoint: integration.endpoint,
        method: integration.method
      },
      formula: {
        id: formula.id,
        version: formula.version
      },
      payload: testResult.payload,
      note: 'This is a dry-run. No actual request was sent.'
    };
  }

  // ==================== FORMULAS ====================

  /**
   * Criar fórmula
   */
  async createFormula(integrationId, brandId, data) {
    // 1. Verifica se integração existe e pertence à marca
    const integration = await this.getIntegrationById(integrationId, brandId);

    // 2. Valida fórmula com FormulaEngine
    const validation = FormulaEngine.validateFormula(data);
    if (!validation.valid) {
      throw new ValidationError(`Invalid formula: ${validation.errors.join(', ')}`);
    }

    // 3. Desativa fórmulas anteriores (apenas 1 ativa por vez)
    if (data.active) {
      await models.ProviderFormula.update(
        { active: false },
        { where: { provider_id: integrationId, active: true } }
      );
    }

    // 4. Determina próxima versão
    const lastVersion = await models.ProviderFormula.max('version', {
      where: { provider_id: integrationId }
    });

    const nextVersion = (lastVersion || 0) + 1;

    // 5. Cria fórmula
    const formula = await models.ProviderFormula.create({
      provider_id: integrationId,
      version: nextVersion,
      payload_template: data.payload_template,
      rules: data.rules || {},
      active: data.active !== undefined ? data.active : true
    });

    logger.info(`[ProviderService] Formula ${formula.id} v${nextVersion} created for integration ${integrationId}`);

    return formula;
  }

  /**
   * Listar fórmulas de uma integração
   */
  async listFormulas(integrationId, brandId) {
    // Verifica se integração existe
    await this.getIntegrationById(integrationId, brandId);

    const formulas = await models.ProviderFormula.findAll({
      where: { provider_id: integrationId },
      order: [['version', 'DESC']]
    });

    return formulas;
  }

  /**
   * Ativar fórmula (versão específica)
   */
  async activateFormula(formulaId, integrationId, brandId) {
    // 1. Verifica se integração existe
    await this.getIntegrationById(integrationId, brandId);

    // 2. Busca fórmula
    const formula = await models.ProviderFormula.findOne({
      where: { id: formulaId, provider_id: integrationId }
    });

    if (!formula) {
      throw new NotFoundError('Formula not found');
    }

    // 3. Desativa outras fórmulas
    await models.ProviderFormula.update(
      { active: false },
      { where: { provider_id: integrationId, active: true } }
    );

    // 4. Ativa esta fórmula
    await formula.update({ active: true });

    logger.info(`[ProviderService] Formula ${formulaId} v${formula.version} activated`);

    return formula;
  }

  // ==================== DISPATCH ====================

  /**
   * Enviar evento para integração
   */
  async dispatchEvent(eventData, brandId) {
    // 1. Valida dados do evento com Engine
    const validation = ProviderDispatchEngine.validateEventData(eventData);
    if (!validation.valid) {
      throw new ValidationError(`Invalid event: ${validation.errors.join(', ')}`);
    }

    // 2. Busca integrações ativas da marca
    const integrations = await models.ProviderIntegration.findAll({
      where: { brand_id: brandId, active: true },
      include: [
        {
          model: models.ProviderFormula,
          as: 'formulas',
          where: { active: true },
          required: true
        }
      ]
    });

    if (integrations.length === 0) {
      throw new NotFoundError('No active integrations found for this brand');
    }

    // 3. Usa Engine para encontrar integração que combina com evento
    const matchingIntegration = ProviderDispatchEngine.findMatchingIntegration(
      integrations,
      eventData
    );

    if (!matchingIntegration) {
      throw new NotFoundError('No integration matches this event type');
    }

    // 4. Busca histórico de dispatches (para rate limit / circuit breaker)
    const recentDispatches = await models.ProviderDispatchLog.findAll({
      where: {
        provider_id: matchingIntegration.id,
        created_at: {
          [models.Sequelize.Op.gte]: new Date(Date.now() - 60000) // Último minuto
        }
      }
    });

    const dispatchHistory = {
      last_minute_count: recentDispatches.length,
      recent_failures: recentDispatches.filter(d => d.status === 'failed').length,
      total_attempts: recentDispatches.length
    };

    // 5. Usa Engine para validar se pode fazer dispatch
    const canDispatch = ProviderDispatchEngine.canDispatch(
      matchingIntegration,
      dispatchHistory
    );

    if (!canDispatch.allowed) {
      logger.warn(`[ProviderService] Dispatch blocked: ${canDispatch.reason}`);
      throw new ValidationError(`Cannot dispatch: ${canDispatch.reason}`);
    }

    // 6. Busca fórmula ativa
    const formula = matchingIntegration.formulas[0];

    // 7. Usa FormulaEngine para construir payload
    const payload = FormulaEngine.buildPayload(formula, eventData.payload);

    // 8. Cria hash para deduplicação
    const requestHash = ProviderDispatchEngine.createRequestHash(
      matchingIntegration.endpoint,
      payload
    );

    // 9. Verifica deduplicação (mesmo request nos últimos 5 minutos)
    const duplicate = await models.ProviderDispatchLog.findOne({
      where: {
        request_hash: requestHash,
        created_at: {
          [models.Sequelize.Op.gte]: new Date(Date.now() - 5 * 60000)
        }
      }
    });

    if (duplicate) {
      logger.info(`[ProviderService] Duplicate request detected, skipping dispatch`);
      return {
        success: true,
        skipped: true,
        reason: 'Duplicate request',
        log_id: duplicate.id
      };
    }

    // 10. Executa dispatch HTTP
    const dispatchResult = await this._executeHttpDispatch(
      matchingIntegration,
      payload,
      requestHash
    );

    logger.info(`[ProviderService] Event dispatched: ${dispatchResult.log_id} (${dispatchResult.status})`);

    return dispatchResult;
  }

  /**
   * Executa HTTP request para o provider
   * @private
   */
  async _executeHttpDispatch(integration, payload, requestHash) {
    const startTime = Date.now();

    try {
      // Prepara headers de autenticação
      const headers = this._buildAuthHeaders(integration);

      // Faz request HTTP
      const response = await axios({
        method: integration.method,
        url: integration.endpoint,
        data: payload,
        headers,
        timeout: integration.timeout_ms || 30000
      });

      const responseTime = Date.now() - startTime;

      // Verifica se resposta é sucesso (usa Engine)
      const isSuccess = ProviderDispatchEngine.isSuccessResponse(response.status);

      // Cria log
      const log = await models.ProviderDispatchLog.create({
        provider_id: integration.id,
        event_type: payload.event_type || 'unknown',
        request_payload: payload,
        request_hash: requestHash,
        response_status: response.status,
        response_body: response.data,
        response_time_ms: responseTime,
        status: isSuccess ? 'success' : 'failed',
        error_message: isSuccess ? null : 'Non-2xx status code'
      });

      return {
        success: isSuccess,
        log_id: log.id,
        status: response.status,
        response_time_ms: responseTime
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;

      // Cria log de erro
      const log = await models.ProviderDispatchLog.create({
        provider_id: integration.id,
        event_type: payload.event_type || 'unknown',
        request_payload: payload,
        request_hash: requestHash,
        response_status: error.response?.status || null,
        response_body: error.response?.data || null,
        response_time_ms: responseTime,
        status: 'failed',
        error_message: error.message
      });

      logger.error(`[ProviderService] Dispatch failed: ${error.message}`);

      return {
        success: false,
        log_id: log.id,
        error: error.message,
        response_time_ms: responseTime
      };
    }
  }

  /**
   * Constrói headers de autenticação
   * @private
   */
  _buildAuthHeaders(integration) {
    const headers = {
      'Content-Type': 'application/json'
    };

    if (integration.auth_type === 'none') {
      return headers;
    }

    // Descriptografa auth_config
    const authConfig = integration.decryptAuthConfig();

    switch (integration.auth_type) {
      case 'bearer':
        headers['Authorization'] = `Bearer ${authConfig.token}`;
        break;

      case 'basic':
        const encoded = Buffer.from(`${authConfig.username}:${authConfig.password}`).toString('base64');
        headers['Authorization'] = `Basic ${encoded}`;
        break;

      case 'header':
        headers[authConfig.header_name] = authConfig.header_value;
        break;

      case 'api_key':
        headers[authConfig.key_name || 'X-API-Key'] = authConfig.api_key;
        break;
    }

    return headers;
  }

  // ==================== LOGS & STATS ====================

  /**
   * Buscar logs de dispatch
   */
  async getDispatchLogs(integrationId, brandId, filters = {}) {
    // Verifica se integração existe
    await this.getIntegrationById(integrationId, brandId);

    const where = { provider_id: integrationId };

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.date_from) {
      where.created_at = {
        [models.Sequelize.Op.gte]: new Date(filters.date_from)
      };
    }

    const logs = await models.ProviderDispatchLog.findAll({
      where,
      order: [['created_at', 'DESC']],
      limit: filters.limit || 50
    });

    return logs;
  }

  /**
   * Estatísticas de dispatch
   */
  async getDispatchStats(integrationId, brandId) {
    // Verifica se integração existe
    await this.getIntegrationById(integrationId, brandId);

    // Busca logs
    const logs = await models.ProviderDispatchLog.findAll({
      where: { provider_id: integrationId }
    });

    // Usa Engine para calcular estatísticas
    const stats = ProviderDispatchEngine.calculateDispatchStats(logs);

    return stats;
  }
}

export default new ProviderSelfService();
