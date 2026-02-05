/**
 * Provider Self-Service Routes
 *
 * 🎯 RESPONSABILIDADE: Definir rotas, middlewares, autorização
 *
 * ✅ PODE:
 * - Definir rotas HTTP
 * - Aplicar middlewares
 * - Autorização
 * - Documentação Swagger
 *
 * ❌ NÃO PODE:
 * - Validar dados de negócio
 * - Acessar banco de dados
 * - Ter lógica de negócio
 *
 * 📚 Referência: ARCHITECTURE-CLEAN-PATTERN.md
 */

import { Router } from 'express';
import ProviderSelfServiceController from '../Controller/ProviderSelfServiceController.js';
import { authMiddleware, authorize } from '../Middleware/auth.middleware.js';

const router = Router();

// Todas as rotas requerem autenticação
router.use(authMiddleware);

// ==================== INTEGRATIONS ====================

/**
 * @swagger
 * /api/v1/provider/integrations:
 *   post:
 *     summary: Criar integração
 *     tags: [Provider]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - endpoint
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Webhook HubSpot"
 *               endpoint:
 *                 type: string
 *                 example: "https://api.hubspot.com/webhooks/v1/events"
 *               method:
 *                 type: string
 *                 enum: [GET, POST, PUT, PATCH, DELETE]
 *                 default: POST
 *               auth_type:
 *                 type: string
 *                 enum: [none, bearer, basic, header, api_key]
 *                 default: none
 *               auth_config:
 *                 type: object
 *                 example: { "token": "your-api-token" }
 *               rate_limit_per_minute:
 *                 type: integer
 *                 example: 60
 *               timeout_ms:
 *                 type: integer
 *                 example: 30000
 *               event_types:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["client.created", "interaction.created"]
 *     responses:
 *       201:
 *         description: Integration created
 *       400:
 *         description: Validation error
 *       409:
 *         description: Integration name already exists
 */
router.post('/integrations',
  authorize('manage_integrations'),
  ProviderSelfServiceController.createIntegration
);

/**
 * @swagger
 * /api/v1/provider/integrations:
 *   get:
 *     summary: Listar integrações
 *     tags: [Provider]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: active
 *         schema:
 *           type: boolean
 *         description: Filtrar por status ativo
 */
router.get('/integrations',
  authorize('view_integrations', 'manage_integrations'),
  ProviderSelfServiceController.listIntegrations
);

/**
 * @swagger
 * /api/v1/provider/integrations/{id}:
 *   get:
 *     summary: Buscar integração por ID
 *     tags: [Provider]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 */
router.get('/integrations/:id',
  authorize('view_integrations', 'manage_integrations'),
  ProviderSelfServiceController.getIntegrationById
);

/**
 * @swagger
 * /api/v1/provider/integrations/{id}:
 *   put:
 *     summary: Atualizar integração
 *     tags: [Provider]
 *     security:
 *       - bearerAuth: []
 */
router.put('/integrations/:id',
  authorize('manage_integrations'),
  ProviderSelfServiceController.updateIntegration
);

/**
 * @swagger
 * /api/v1/provider/integrations/{id}:
 *   delete:
 *     summary: Deletar integração
 *     tags: [Provider]
 *     security:
 *       - bearerAuth: []
 */
router.delete('/integrations/:id',
  authorize('manage_integrations'),
  ProviderSelfServiceController.deleteIntegration
);

/**
 * @swagger
 * /api/v1/provider/integrations/{id}/test:
 *   post:
 *     summary: Testar integração (dry-run)
 *     tags: [Provider]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - sample_data
 *             properties:
 *               sample_data:
 *                 type: object
 *                 example:
 *                   client:
 *                     name: "João Silva"
 *                     email: "joao@example.com"
 *                     phone: "11999999999"
 *     responses:
 *       200:
 *         description: Test completed
 */
router.post('/integrations/:id/test',
  authorize('manage_integrations'),
  ProviderSelfServiceController.testIntegration
);

// ==================== FORMULAS ====================

/**
 * @swagger
 * /api/v1/provider/integrations/{id}/formulas:
 *   post:
 *     summary: Criar fórmula
 *     tags: [Provider]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - payload_template
 *             properties:
 *               payload_template:
 *                 type: object
 *                 example:
 *                   event: "contact.created"
 *                   contact:
 *                     firstName: "{{client.first_name}}"
 *                     lastName: "{{client.last_name}}"
 *                     email: "{{client.email}}"
 *                     phone: "{{client.phone}}"
 *               rules:
 *                 type: object
 *                 properties:
 *                   transforms:
 *                     type: object
 *                     example:
 *                       "client.phone": ["digits_only"]
 *                       "client.email": ["lowercase", "trim"]
 *               active:
 *                 type: boolean
 *                 default: true
 */
router.post('/integrations/:id/formulas',
  authorize('manage_integrations'),
  ProviderSelfServiceController.createFormula
);

/**
 * @swagger
 * /api/v1/provider/integrations/{id}/formulas:
 *   get:
 *     summary: Listar fórmulas
 *     tags: [Provider]
 *     security:
 *       - bearerAuth: []
 */
router.get('/integrations/:id/formulas',
  authorize('view_integrations', 'manage_integrations'),
  ProviderSelfServiceController.listFormulas
);

/**
 * @swagger
 * /api/v1/provider/integrations/{id}/formulas/{formulaId}/activate:
 *   post:
 *     summary: Ativar fórmula (versão específica)
 *     tags: [Provider]
 *     security:
 *       - bearerAuth: []
 */
router.post('/integrations/:id/formulas/:formulaId/activate',
  authorize('manage_integrations'),
  ProviderSelfServiceController.activateFormula
);

// ==================== DISPATCH ====================

/**
 * @swagger
 * /api/v1/provider/dispatch:
 *   post:
 *     summary: Enviar evento para integração
 *     tags: [Provider]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - event_type
 *               - payload
 *             properties:
 *               event_type:
 *                 type: string
 *                 example: "client.created"
 *               payload:
 *                 type: object
 *                 example:
 *                   client:
 *                     id: 123
 *                     name: "João Silva"
 *                     email: "joao@example.com"
 *                     phone: "11999999999"
 *                     created_at: "2026-02-04T10:00:00Z"
 *     responses:
 *       200:
 *         description: Event dispatched
 *       400:
 *         description: Validation error
 */
router.post('/dispatch',
  authorize('dispatch_events'),
  ProviderSelfServiceController.dispatchEvent
);

// ==================== LOGS & STATS ====================

/**
 * @swagger
 * /api/v1/provider/integrations/{id}/logs:
 *   get:
 *     summary: Buscar logs de dispatch
 *     tags: [Provider]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [success, failed, pending]
 *       - in: query
 *         name: date_from
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 */
router.get('/integrations/:id/logs',
  authorize('view_integrations', 'manage_integrations'),
  ProviderSelfServiceController.getDispatchLogs
);

/**
 * @swagger
 * /api/v1/provider/integrations/{id}/stats:
 *   get:
 *     summary: Estatísticas de dispatch
 *     tags: [Provider]
 *     security:
 *       - bearerAuth: []
 */
router.get('/integrations/:id/stats',
  authorize('view_integrations', 'manage_integrations'),
  ProviderSelfServiceController.getDispatchStats
);

export default router;
