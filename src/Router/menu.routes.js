import { Router } from 'express';
import MenuController from '../Controller/MenuController.js';
import { authMiddleware, authorize } from '../Middleware/auth.middleware.js';

const router = Router();

/**
 * @swagger
 * /api/v1/menu:
 *   get:
 *     summary: Retorna o menu do usuário logado
 *     description: Retorna a estrutura do menu filtrada pelas permissões do usuário autenticado
 *     tags: [Menu]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Menu do usuário
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     menu:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                             example: dashboard
 *                           label:
 *                             type: string
 *                             example: Dashboard
 *                           icon:
 *                             type: string
 *                             example: dashboard
 *                           path:
 *                             type: string
 *                             example: /dashboard
 *                           permission:
 *                             type: string
 *                             example: view_dashboard
 *                           children:
 *                             type: array
 *                             items:
 *                               type: object
 *                     permissions:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example: ["view_dashboard", "view_clients", "create_clients"]
 *       401:
 *         description: Não autorizado
 */
router.get('/', authMiddleware, MenuController.getMenu);

/**
 * @swagger
 * /api/v1/menu/full:
 *   get:
 *     summary: Retorna o menu completo do sistema
 *     description: Retorna toda a estrutura do menu sem filtros (apenas para admins)
 *     tags: [Menu]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Menu completo
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *       401:
 *         description: Não autorizado
 *       403:
 *         description: Sem permissão
 */
router.get('/full', authMiddleware, authorize(['admin_access']), MenuController.getFullMenu);

/**
 * @swagger
 * /api/v1/menu/permissions:
 *   get:
 *     summary: Retorna todas as permissões disponíveis
 *     description: Lista todas as permissões existentes no sistema (apenas para admins)
 *     tags: [Menu]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de permissões
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     type: string
 *                   example: ["view_dashboard", "view_clients", "create_clients", "admin_access"]
 *       401:
 *         description: Não autorizado
 *       403:
 *         description: Sem permissão
 */
router.get('/permissions', authMiddleware, authorize(['admin_access']), MenuController.getAllPermissions);

export default router;
