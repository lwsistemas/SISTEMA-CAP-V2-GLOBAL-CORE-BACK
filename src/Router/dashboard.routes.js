import express from 'express';
import DashboardController from '../Controller/DashboardController.js';
import { authMiddleware } from '../Middleware/auth.middleware.js';
import { hierarchyMiddleware } from '../Middleware/hierarchy.middleware.js';

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Dashboard
 *   description: Endpoints para resumo e estatísticas do dashboard
 */

/**
 * @swagger
 * /api/v1/dashboard/summary:
 *   get:
 *     summary: Obter resumo completo do dashboard
 *     description: Retorna resumo agregado de clientes, times, agentes e financeiro
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: month
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *         description: Mês para filtro financeiro (1-12). Default = mês atual
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *           minimum: 2000
 *         description: Ano para filtro financeiro. Default = ano atual
 *     responses:
 *       200:
 *         description: Resumo obtido com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Resumo do dashboard obtido com sucesso"
 *                 data:
 *                   type: object
 *                   properties:
 *                     clientes:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: integer
 *                         emTimes:
 *                           type: integer
 *                         descartados:
 *                           type: integer
 *                         porStatus:
 *                           type: object
 *                     times:
 *                       type: object
 *                       properties:
 *                         totalAtivos:
 *                           type: integer
 *                         totalInativos:
 *                           type: integer
 *                         distribuicao:
 *                           type: array
 *                           items:
 *                             type: object
 *                     agentes:
 *                       type: object
 *                       properties:
 *                         totalCadastrados:
 *                           type: integer
 *                         alocados:
 *                           type: integer
 *                         semTime:
 *                           type: integer
 *                         performance:
 *                           type: array
 *                           items:
 *                             type: object
 *                     financeiro:
 *                       type: object
 *                       properties:
 *                         entradaMensal:
 *                           type: string
 *                         saidaMensal:
 *                           type: string
 *                         saldo:
 *                           type: string
 *                         contratosFechados:
 *                           type: integer
 *                         valorContratos:
 *                           type: string
 *       401:
 *         description: Não autenticado
 *       500:
 *         description: Erro no servidor
 */
router.get('/summary', authMiddleware, hierarchyMiddleware, DashboardController.getDashboardSummary);

/**
 * @swagger
 * /api/v1/dashboard/clients:
 *   get:
 *     summary: Obter resumo de clientes
 *     description: Retorna estatísticas detalhadas sobre clientes
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Resumo de clientes obtido com sucesso
 *       401:
 *         description: Não autenticado
 *       500:
 *         description: Erro no servidor
 */
router.get('/clients', authMiddleware, hierarchyMiddleware, DashboardController.getClientsSummary);

/**
 * @swagger
 * /api/v1/dashboard/teams:
 *   get:
 *     summary: Obter resumo de times
 *     description: Retorna estatísticas sobre times, agentes e distribuição
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Resumo de times obtido com sucesso
 *       401:
 *         description: Não autenticado
 *       500:
 *         description: Erro no servidor
 */
router.get('/teams', authMiddleware, hierarchyMiddleware, DashboardController.getTeamsSummary);

/**
 * @swagger
 * /api/v1/dashboard/agents:
 *   get:
 *     summary: Obter resumo de agentes
 *     description: Retorna estatísticas sobre agentes e performance
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Resumo de agentes obtido com sucesso
 *       401:
 *         description: Não autenticado
 *       500:
 *         description: Erro no servidor
 */
router.get('/agents', authMiddleware, hierarchyMiddleware, DashboardController.getAgentsSummary);

/**
 * @swagger
 * /api/v1/dashboard/financial:
 *   get:
 *     summary: Obter resumo financeiro
 *     description: Retorna estatísticas financeiras (entrada, saída, contratos)
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: month
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *         description: Mês para filtro (1-12). Default = mês atual
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *           minimum: 2000
 *         description: Ano para filtro. Default = ano atual
 *     responses:
 *       200:
 *         description: Resumo financeiro obtido com sucesso
 *       401:
 *         description: Não autenticado
 *       500:
 *         description: Erro no servidor
 */
router.get('/financial', authMiddleware, hierarchyMiddleware, DashboardController.getFinancialSummary);

export default router;
