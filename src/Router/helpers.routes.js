import { Router } from 'express';
import HelperController from '../Controller/HelperController.js';
import { authMiddleware } from '../Middleware/auth.middleware.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Helpers
 *   description: Endpoints auxiliares para dropdowns e selects
 */

/**
 * @swagger
 * /api/v1/helpers/teams/dropdown:
 *   get:
 *     summary: Listar times para dropdown
 *     description: Retorna lista simples de times ativos
 *     tags: [Helpers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de times
 */
router.get('/teams/dropdown', authMiddleware, HelperController.getTeamsDropdown);

/**
 * @swagger
 * /api/v1/helpers/managers/dropdown:
 *   get:
 *     summary: Listar managers para dropdown
 *     description: Retorna lista simples de managers ativos
 *     tags: [Helpers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de managers
 */
router.get('/managers/dropdown', authMiddleware, HelperController.getManagersDropdown);

/**
 * @swagger
 * /api/v1/helpers/users/available:
 *   get:
 *     summary: Listar usuários disponíveis para role
 *     description: Retorna usuários que não possuem determinada role
 *     tags: [Helpers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [manager, agent]
 *         description: Role para filtrar
 *     responses:
 *       200:
 *         description: Lista de usuários disponíveis
 */
router.get('/users/available', authMiddleware, HelperController.getUsersAvailableForRole);

export default router;
