import express from 'express';
import FirstAccessController from '../Controller/FirstAccessController.js';

const router = express.Router();

/**
 * @swagger
 * /api/v1/first-access/validate:
 *   post:
 *     summary: Validar dados pessoais e enviar token via WhatsApp (PÚBLICO)
 *     tags: [FirstAccess]
 *     description: Rota pública para validar email, CPF e telefone. Envia código de 6 dígitos via WhatsApp.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - cpf
 *             properties:
 *               fullName:
 *                 type: string
 *                 example: "João Silva"
 *                 description: "Nome completo (informativo)"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "joao@exemplo.com"
 *               phone:
 *                 type: string
 *                 example: "(11) 99999-9999"
 *                 description: "Telefone (aceita qualquer formato, será normalizado)"
 *               cpf:
 *                 type: string
 *                 example: "123.456.789-00"
 *                 description: "CPF (aceita qualquer formato, será normalizado)"
 *     responses:
 *       200:
 *         description: Token enviado com sucesso
 *       400:
 *         description: Dados inválidos
 *       404:
 *         description: Usuário não encontrado ou já realizou primeiro acesso
 */
router.post(
  '/validate',
  FirstAccessController.validateAndSendToken
);

/**
 * @swagger
 * /api/v1/first-access/change-password:
 *   post:
 *     summary: Trocar senha usando token do WhatsApp (PÚBLICO)
 *     tags: [FirstAccess]
 *     description: Rota pública para trocar senha no primeiro acesso usando código recebido via WhatsApp
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - cpf
 *               - token
 *               - newPassword
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "joao@exemplo.com"
 *               cpf:
 *                 type: string
 *                 example: "123.456.789-00"
 *                 description: "CPF (aceita qualquer formato, será normalizado)"
 *               token:
 *                 type: string
 *                 example: "123456"
 *                 description: "Código de 6 dígitos recebido via WhatsApp"
 *               newPassword:
 *                 type: string
 *                 example: "MinhaNovaSenh@123"
 *                 description: "Nova senha (mínimo 6 caracteres)"
 *     responses:
 *       200:
 *         description: Senha alterada com sucesso
 *       400:
 *         description: Token inválido ou expirado
 *       404:
 *         description: Usuário não encontrado
 */
router.post(
  '/change-password',
  FirstAccessController.changePasswordWithToken
);

export default router;
