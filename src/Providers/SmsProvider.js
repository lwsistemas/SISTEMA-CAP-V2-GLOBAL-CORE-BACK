import { config } from '../Config/env.js';
import { logger } from '../Config/logger.js';

/**
 * Provider de SMS
 *
 * Responsável por enviar SMS utilizando serviço externo (Twilio, AWS SNS, etc.)
 * Este é um exemplo básico que deve ser adaptado para o provider escolhido
 */
class SmsProvider {
  constructor() {
    this.provider = config.sms.provider;
    this.apiKey = config.sms.apiKey;
    this.apiSecret = config.sms.apiSecret;
  }

  async sendSms(to, message) {
    try {
      // TODO: Implementar integração com provider de SMS
      // Exemplo com Twilio:
      // const twilio = require('twilio')(this.apiKey, this.apiSecret);
      // await twilio.messages.create({
      //   body: message,
      //   to: to,
      //   from: '+15555555555'
      // });

      logger.info(`SMS enviado para ${to}: ${message}`);

      // Retorno simulado
      return {
        success: true,
        to,
        message,
        provider: this.provider,
      };
    } catch (error) {
      logger.error('Erro ao enviar SMS:', error);
      throw error;
    }
  }

  async sendOtp(to, code) {
    const message = `Seu código de verificação é: ${code}. Válido por 5 minutos.`;
    return this.sendSms(to, message);
  }

  async sendAlert(to, alertMessage) {
    const message = `[ALERTA] ${alertMessage}`;
    return this.sendSms(to, message);
  }

  async sendBulkSms(recipients, message) {
    const results = [];

    for (const to of recipients) {
      try {
        const result = await this.sendSms(to, message);
        results.push({ ...result, success: true });
      } catch (error) {
        results.push({ to, success: false, error: error.message });
      }
    }

    return results;
  }

  validatePhoneNumber(phone) {
    // Validação básica de número brasileiro
    const regex = /^\+?55\s?(?:\(?[1-9]{2}\)?\s?)?(?:9\s?)?[6-9]\d{3}[-\s]?\d{4}$/;
    return regex.test(phone);
  }
}

export default new SmsProvider();
