/**
 * ProviderSelfServiceController
 *
 * 🎯 RESPONSABILIDADE: Interface HTTP para Provider Self-Service
 *
 * ✅ PODE:
 * - Extrair dados de req.body/params/query
 * - Validações SIMPLES de formato
 * - Chamar Service
 * - Retornar ApiResponse
 *
 * ❌ NÃO PODE:
 * - Chamar Engine/Repository diretamente
 * - Ter lógica de negócio
 * - Acessar banco de dados
 *
 * 📚 Referência: ARCHITECTURE-CLEAN-PATTERN.md
 */

import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../dto/ApiResponse.js';
import ProviderSelfService from '../Service/ProviderSelfService.js';

class ProviderSelfServiceController {
  // ==================== INTEGRATIONS ====================

  /**
   * @route POST /api/v1/provider/integrations
   * @desc Criar integração
   * @access Private (Brand Admin)
   */
  createIntegration = asyncHandler(async (req, res) => {
    const brandId = req.user.brand_id;

    const integration = await ProviderSelfService.createIntegration(req.body, brandId);

    return ApiResponse.created(res, integration, 'Integration created successfully');
  });

  /**
   * @route GET /api/v1/provider/integrations
   * @desc Listar integrações
   * @access Private (Brand Admin)
   */
  listIntegrations = asyncHandler(async (req, res) => {
    const brandId = req.user.brand_id;
    const { active } = req.query;

    const filters = {};
    if (active !== undefined) {
      filters.active = active === 'true';
    }

    const integrations = await ProviderSelfService.listIntegrations(brandId, filters);

    return ApiResponse.success(res, integrations, 'Integrations retrieved');
  });

  /**
   * @route GET /api/v1/provider/integrations/:id
   * @desc Buscar integração por ID
   * @access Private (Brand Admin)
   */
  getIntegrationById = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const brandId = req.user.brand_id;

    const integration = await ProviderSelfService.getIntegrationById(id, brandId);

    return ApiResponse.success(res, integration, 'Integration retrieved');
  });

  /**
   * @route PUT /api/v1/provider/integrations/:id
   * @desc Atualizar integração
   * @access Private (Brand Admin)
   */
  updateIntegration = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const brandId = req.user.brand_id;

    const integration = await ProviderSelfService.updateIntegration(id, brandId, req.body);

    return ApiResponse.success(res, integration, 'Integration updated');
  });

  /**
   * @route DELETE /api/v1/provider/integrations/:id
   * @desc Deletar integração
   * @access Private (Brand Admin)
   */
  deleteIntegration = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const brandId = req.user.brand_id;

    await ProviderSelfService.deleteIntegration(id, brandId);

    return ApiResponse.noContent(res);
  });

  /**
   * @route POST /api/v1/provider/integrations/:id/test
   * @desc Testar integração (dry-run)
   * @access Private (Brand Admin)
   */
  testIntegration = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const brandId = req.user.brand_id;

    // Validação simples: sample_data é obrigatório
    if (!req.body.sample_data) {
      return ApiResponse.error(res, 'sample_data is required', 400);
    }

    const result = await ProviderSelfService.testIntegration(
      id,
      brandId,
      req.body.sample_data
    );

    return ApiResponse.success(res, result, 'Test completed');
  });

  // ==================== FORMULAS ====================

  /**
   * @route POST /api/v1/provider/integrations/:id/formulas
   * @desc Criar fórmula
   * @access Private (Brand Admin)
   */
  createFormula = asyncHandler(async (req, res) => {
    const { id: integrationId } = req.params;
    const brandId = req.user.brand_id;

    const formula = await ProviderSelfService.createFormula(
      integrationId,
      brandId,
      req.body
    );

    return ApiResponse.created(res, formula, 'Formula created');
  });

  /**
   * @route GET /api/v1/provider/integrations/:id/formulas
   * @desc Listar fórmulas
   * @access Private (Brand Admin)
   */
  listFormulas = asyncHandler(async (req, res) => {
    const { id: integrationId } = req.params;
    const brandId = req.user.brand_id;

    const formulas = await ProviderSelfService.listFormulas(integrationId, brandId);

    return ApiResponse.success(res, formulas, 'Formulas retrieved');
  });

  /**
   * @route POST /api/v1/provider/integrations/:id/formulas/:formulaId/activate
   * @desc Ativar fórmula
   * @access Private (Brand Admin)
   */
  activateFormula = asyncHandler(async (req, res) => {
    const { id: integrationId, formulaId } = req.params;
    const brandId = req.user.brand_id;

    const formula = await ProviderSelfService.activateFormula(
      formulaId,
      integrationId,
      brandId
    );

    return ApiResponse.success(res, formula, 'Formula activated');
  });

  // ==================== DISPATCH ====================

  /**
   * @route POST /api/v1/provider/dispatch
   * @desc Enviar evento para integração
   * @access Private (System/Webhook)
   */
  dispatchEvent = asyncHandler(async (req, res) => {
    const brandId = req.user?.brand_id || req.body.brand_id;

    // Validação simples: brand_id é obrigatório
    if (!brandId) {
      return ApiResponse.error(res, 'brand_id is required', 400);
    }

    const result = await ProviderSelfService.dispatchEvent(req.body, brandId);

    if (result.skipped) {
      return ApiResponse.success(res, result, 'Dispatch skipped (duplicate)');
    }

    return ApiResponse.success(res, result, 'Event dispatched');
  });

  // ==================== LOGS & STATS ====================

  /**
   * @route GET /api/v1/provider/integrations/:id/logs
   * @desc Buscar logs de dispatch
   * @access Private (Brand Admin)
   */
  getDispatchLogs = asyncHandler(async (req, res) => {
    const { id: integrationId } = req.params;
    const brandId = req.user.brand_id;
    const { status, date_from, limit } = req.query;

    const filters = { status, date_from, limit: parseInt(limit) || 50 };

    const logs = await ProviderSelfService.getDispatchLogs(
      integrationId,
      brandId,
      filters
    );

    return ApiResponse.success(res, logs, 'Logs retrieved');
  });

  /**
   * @route GET /api/v1/provider/integrations/:id/stats
   * @desc Estatísticas de dispatch
   * @access Private (Brand Admin)
   */
  getDispatchStats = asyncHandler(async (req, res) => {
    const { id: integrationId } = req.params;
    const brandId = req.user.brand_id;

    const stats = await ProviderSelfService.getDispatchStats(integrationId, brandId);

    return ApiResponse.success(res, stats, 'Stats retrieved');
  });
}

export default new ProviderSelfServiceController();
