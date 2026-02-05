import nodemailer from 'nodemailer';
import { config } from '../Config/env.js';
import { logger } from '../Config/logger.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Provider de Email
 *
 * Responsável por enviar emails utilizando Nodemailer
 */
class MailProvider {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: config.mail.host,
      port: config.mail.port,
      secure: config.mail.secure,
      auth: {
        user: config.mail.user,
        pass: config.mail.password,
      },
    });
  }

  async sendEmail(to, subject, template, data) {
    try {
      // Carregar template
      const templatePath = path.resolve(__dirname, '..', 'templates', `${template}.html`);
      let html = await fs.readFile(templatePath, 'utf-8');

      // Substituir variáveis no template
      Object.keys(data).forEach((key) => {
        const regex = new RegExp(`{{${key}}}`, 'g');
        html = html.replace(regex, data[key]);
      });

      // Enviar email
      const info = await this.transporter.sendMail({
        from: config.mail.from,
        to,
        subject,
        html,
      });

      logger.info(`Email enviado: ${info.messageId}`);

      return info;
    } catch (error) {
      logger.error('Erro ao enviar email:', error);
      throw error;
    }
  }

  async sendSimpleEmail(to, subject, text) {
    try {
      const info = await this.transporter.sendMail({
        from: config.mail.from,
        to,
        subject,
        text,
      });

      logger.info(`Email simples enviado: ${info.messageId}`);

      return info;
    } catch (error) {
      logger.error('Erro ao enviar email simples:', error);
      throw error;
    }
  }

  async verifyConnection() {
    try {
      await this.transporter.verify();
      logger.info('✅ Conexão SMTP verificada com sucesso');
      return true;
    } catch (error) {
      logger.error('❌ Erro ao verificar conexão SMTP:', error);
      return false;
    }
  }
}

export default new MailProvider();
