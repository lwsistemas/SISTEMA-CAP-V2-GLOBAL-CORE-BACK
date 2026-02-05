import axios from 'axios';
import { logger } from '../Config/logger.js';

/**
 * Service para envio de mensagens via WhatsApp (UltraMsg API)
 */
class WhatsAppService {
  constructor() {
    this.instanceId = process.env.ULTRAMSG_INSTANCE_ID;
    this.token = process.env.ULTRAMSG_TOKEN;

    if (!this.instanceId || !this.token) {
      logger.warn('[WhatsAppService] Credenciais UltraMsg não configuradas no .env');
    }
  }

  /**
   * Enviar mensagem de texto para um número
   * @param {string} to - Número de telefone (formato: +5511999999999 ou 5511999999999)
   * @param {string} message - Mensagem a ser enviada
   * @returns {Promise<object>} Resposta da API
   */
  async sendMessage(to, message) {
    if (!this.instanceId || !this.token) {
      throw new Error('WhatsApp API não configurada. Verifique ULTRAMSG_INSTANCE_ID e ULTRAMSG_TOKEN no .env');
    }

    // Normalizar número (remover caracteres especiais)
    const phoneNumber = to.replace(/[^\d]/g, '');

    const url = `https://api.ultramsg.com/${this.instanceId}/messages/chat`;

    const payload = new URLSearchParams();
    payload.append('token', this.token);
    payload.append('to', phoneNumber);
    payload.append('body', message);

    try {
      logger.info(`[WhatsAppService] Enviando mensagem para ${phoneNumber}`);

      const response = await axios.post(url, payload, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 15000
      });

      logger.info(`[WhatsAppService] Mensagem enviada com sucesso: ${response.data.id || 'OK'}`);
      return response.data;
    } catch (error) {
      logger.error(`[WhatsAppService] Erro ao enviar mensagem: ${error.message}`);
      throw new Error(`Falha ao enviar WhatsApp: ${error.message}`);
    }
  }

  /**
   * Enviar senha temporária via WhatsApp
   * @param {string} phone - Número de telefone
   * @param {string} fullName - Nome completo do usuário
   * @param {string} password - Senha temporária
   */
  async sendTemporaryPassword(phone, fullName, password) {
    const message = `Olá, *${fullName}*! 👋

Seu acesso ao sistema foi criado com sucesso.

*Suas credenciais:*
🔐 Senha temporária: \`${password}\`

⚠️ *IMPORTANTE:*
- Esta senha é temporária
- Altere sua senha no primeiro acesso
- Não compartilhe suas credenciais

Para acessar o sistema, use seu email cadastrado e a senha acima.

Atenciosamente,
Equipe CAP`;

    return await this.sendMessage(phone, message);
  }

  /**
   * Enviar código de verificação via WhatsApp
   * @param {string} phone - Número de telefone
   * @param {string} code - Código de verificação
   */
  async sendVerificationCode(phone, code) {
    const message = `🔐 *Código de Verificação*

Seu código de verificação é: *${code}*

Este código expira em 10 minutos.

⚠️ Se você não solicitou este código, ignore esta mensagem.`;

    return await this.sendMessage(phone, message);
  }
}

export default new WhatsAppService();
