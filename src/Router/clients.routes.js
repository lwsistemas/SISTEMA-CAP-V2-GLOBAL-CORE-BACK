import { Router } from 'express';
import ClientController from '../Controller/ClientController.js';
import { authMiddleware, authorize } from '../Middleware/auth.middleware.js';
import { hierarchyMiddleware } from '../Middleware/hierarchy.middleware.js';

const router = Router();

/**
 * @swagger
 * /api/v1/clients/public/register:
 *   post:
 *     summary: Cadastro público de lead (PÚBLICO - Formulário de captação)
 *     tags: [Clients]
 *     description: Endpoint público para cadastro de leads via formulário do site
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - full_name
 *               - email
 *               - phone
 *             properties:
 *               client_type:
 *                 type: string
 *                 enum: [person, company]
 *                 default: person
 *               full_name:
 *                 type: string
 *                 example: "João Silva"
 *               company_name:
 *                 type: string
 *                 example: "Silva & Cia Ltda"
 *               cpf:
 *                 type: string
 *                 example: "123.456.789-00"
 *               cnpj:
 *                 type: string
 *                 example: "12.345.678/0001-90"
 *               email:
 *                 type: string
 *                 example: "joao@exemplo.com"
 *               phone:
 *                 type: string
 *                 example: "(11) 99999-9999"
 *               whatsapp:
 *                 type: string
 *                 example: "(11) 99999-9999"
 *               source:
 *                 type: string
 *                 example: "website"
 *               campaign:
 *                 type: string
 *                 example: "google-ads-jan-2026"
 *               message:
 *                 type: string
 *                 example: "Gostaria de mais informações sobre os serviços"
 *     responses:
 *       201:
 *         description: Lead cadastrado com sucesso
 *       400:
 *         description: Dados inválidos
 *       409:
 *         description: Email ou CPF/CNPJ já cadastrado
 */
router.post('/public/register', ClientController.publicRegister);

// Todas as rotas abaixo requerem autenticação e hierarquia
router.use(authMiddleware);
router.use(hierarchyMiddleware);

/**
 * @swagger
 * /api/v1/clients/stats:
 *   get:
 *     summary: Estatísticas de clientes
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 */
router.get('/stats', ClientController.getStats);

/**
 * @swagger
 * /api/v1/clients/unassigned:
 *   get:
 *     summary: Buscar clientes sem agente atribuído
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 */
router.get('/unassigned', authorize('manage_clients'), ClientController.getUnassignedClients);

/**
 * @swagger
 * /api/v1/clients:
 *   get:
 *     summary: Listar todos os clientes
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Número da página
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Itens por página
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [lead, prospect, negotiation, customer, active, at_risk, inactive, churned, win_back, reactivated]
 *       - in: query
 *         name: client_type
 *         schema:
 *           type: string
 *           enum: [person, company]
 *       - in: query
 *         name: assigned_agent_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: source
 *         schema:
 *           type: string
 *       - in: query
 *         name: segment
 *         schema:
 *           type: string
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Busca por nome, email, CPF ou CNPJ
 *       - in: query
 *         name: created_from
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: created_to
 *         schema:
 *           type: string
 *           format: date
 */
router.get('/', authorize('view_clients', 'manage_clients'), ClientController.getAllClients);

/**
 * @swagger
 * /api/v1/clients/{id}:
 *   get:
 *     summary: Buscar cliente por ID
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 */
router.get('/:id', authorize('view_clients', 'manage_clients'), ClientController.getClientById);

/**
 * @swagger
 * /api/v1/clients:
 *   post:
 *     summary: Criar novo cliente
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - full_name
 *               - email
 *               - client_type
 *             properties:
 *               client_type:
 *                 type: string
 *                 enum: [person, company]
 *               full_name:
 *                 type: string
 *               company_name:
 *                 type: string
 *               cpf:
 *                 type: string
 *               cnpj:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               mobile:
 *                 type: string
 *               whatsapp:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [lead, prospect, negotiation, customer]
 *               source:
 *                 type: string
 *               segment:
 *                 type: string
 *               assigned_agent_id:
 *                 type: integer
 */
router.post('/', authorize('manage_clients'), ClientController.createClient);

/**
 * @swagger
 * /api/v1/clients/{id}:
 *   put:
 *     summary: Atualizar cliente
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 */
router.put('/:id', authorize('manage_clients'), ClientController.updateClient);

/**
 * @swagger
 * /api/v1/clients/{id}:
 *   delete:
 *     summary: Deletar cliente (soft delete)
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 */
router.delete('/:id', authorize('manage_clients'), ClientController.deleteClient);

/**
 * @swagger
 * /api/v1/clients/{id}/status:
 *   patch:
 *     summary: Atualizar status do cliente
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [lead, prospect, negotiation, customer, active, at_risk, inactive, churned, win_back, reactivated]
 */
router.patch('/:id/status', authorize('manage_clients'), ClientController.updateStatus);

/**
 * @swagger
 * /api/v1/clients/{id}/assign-agent:
 *   post:
 *     summary: Atribuir agente ao cliente
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - agent_id
 *             properties:
 *               agent_id:
 *                 type: integer
 */
router.post('/:id/assign-agent', authorize('manage_clients'), ClientController.assignAgent);

/**
 * @swagger
 * /api/v1/clients/{id}/history:
 *   get:
 *     summary: Buscar histórico do cliente (journey)
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 */
router.get('/:id/history', authorize('view_clients', 'manage_clients'), ClientController.getClientHistory);

/**
 * @swagger
 * /api/v1/clients/{id}/interactions:
 *   post:
 *     summary: Adicionar interação ao cliente
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - interaction_type
 *               - channel
 *             properties:
 *               interaction_type:
 *                 type: string
 *                 enum: [call, email, meeting, whatsapp, sms, visit]
 *               channel:
 *                 type: string
 *               subject:
 *                 type: string
 *               description:
 *                 type: string
 *               outcome:
 *                 type: string
 *               next_action:
 *                 type: string
 *               next_action_date:
 *                 type: string
 *                 format: date-time
 *               duration_minutes:
 *                 type: integer
 */
router.post('/:id/interactions', authorize('manage_clients'), ClientController.addInteraction);

/**
 * @swagger
 * /api/v1/clients/bulk-import:
 *   post:
 *     summary: Importar clientes em lote
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - clients
 *             properties:
 *               clients:
 *                 type: array
 *                 items:
 *                   type: object
 */
router.post('/bulk-import', authorize('manage_clients'), ClientController.bulkImport);

/**
 * @swagger
 * /api/v1/clients/{id}/accept:
 *   post:
 *     summary: Agente aceita o lead atribuído
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 *     description: Muda o status do lead de "lead" para "active" (cliente ativo). Lead não aparecerá mais no pool.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID do cliente/lead
 *     responses:
 *       200:
 *         description: Lead aceito com sucesso
 *       403:
 *         description: Lead não está atribuído a você
 *       400:
 *         description: Cliente não é mais um lead
 */
router.post('/:id/accept', ClientController.acceptLead);

/**
 * @swagger
 * /api/v1/clients/{id}/reject:
 *   post:
 *     summary: Agente rejeita o lead atribuído
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 *     description: Remove atribuição do lead e tenta redistribuir para outro agente
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID do cliente/lead
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *                 example: "Perfil não compatível com nossos serviços"
 *     responses:
 *       200:
 *         description: Lead rejeitado e redistribuído
 *       403:
 *         description: Lead não está atribuído a você
 *       400:
 *         description: Cliente não é mais um lead
 */
router.post('/:id/reject', ClientController.rejectLead);

/**
 * @swagger
 * /api/v1/clients/{id}/finish-call:
 *   post:
 *     summary: Agente finaliza atendimento (volta para "available")
 *     tags: [Clients - Lead Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID do cliente
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               outcome:
 *                 type: string
 *                 enum: [successful, unsuccessful, no_answer, follow_up_required]
 *                 description: Resultado do atendimento
 *               notes:
 *                 type: string
 *                 description: Observações sobre o atendimento
 *     responses:
 *       200:
 *         description: Atendimento finalizado, agente voltou para "available"
 *       403:
 *         description: Você não está atendendo este cliente
 */
router.post('/:id/finish-call', ClientController.finishCall);

export default router;
