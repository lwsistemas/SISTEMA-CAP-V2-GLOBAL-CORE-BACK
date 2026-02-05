import express from 'express';
import CompanySettingsController from '../Controller/CompanySettingsController.js';
import { authMiddleware, authorize } from '../Middleware/auth.middleware.js';

const router = express.Router();

/**
 * @swagger
 * /api/v1/company/public:
 *   get:
 *     summary: Buscar configurações públicas da empresa (PÚBLICO)
 *     tags: [Company]
 *     responses:
 *       200:
 *         description: Configurações públicas retornadas
 */
router.get('/public', CompanySettingsController.getPublicSettings);

/**
 * @swagger
 * /api/v1/company/full:
 *   get:
 *     summary: Buscar configurações completas (ADMIN)
 *     tags: [Company]
 *     security:
 *       - bearerAuth: []
 */
router.get('/full', authMiddleware, authorize('manage_company'), CompanySettingsController.getFullSettings);

/**
 * @swagger
 * /api/v1/company:
 *   put:
 *     summary: Atualizar configurações da empresa (ADMIN)
 *     tags: [Company]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               company_name:
 *                 type: string
 *               trading_name:
 *                 type: string
 *               cnpj:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               address_street:
 *                 type: string
 *               logo_url:
 *                 type: string
 *               primary_color:
 *                 type: string
 *     responses:
 *       200:
 *         description: Configurações atualizadas
 */
router.put('/', authMiddleware, authorize('manage_company'), CompanySettingsController.updateSettings);

export default router;
