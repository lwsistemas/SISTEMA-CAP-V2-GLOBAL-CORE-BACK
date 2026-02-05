import { models } from '../database/index.js';
import { NotFoundError, BadRequestError } from '../exceptions/ApiError.js';
import { logger } from '../Config/logger.js';

/**
 * Service para configurações globais da empresa
 */
class CompanySettingsService {
  /**
   * Buscar configurações da empresa (PÚBLICO - para front carregar na inicialização)
   */
  async getPublicSettings() {
    const settings = await models.CompanySettings.findOne({
      where: { is_active: true },
      attributes: [
        // Dados básicos
        'company_name',
        'trading_name',

        // Contatos públicos
        'phone',
        'whatsapp',
        'email',
        'website',

        // Endereço
        'address_city',
        'address_state',
        'address_country',

        // Identidade visual
        'logo_url',
        'logo_small_url',
        'primary_color',
        'secondary_color',

        // Configurações sistema
        'timezone',
        'date_format',
        'currency',
        'language',

        // Horário de funcionamento
        'business_hours',

        // Redes sociais
        'social_facebook',
        'social_instagram',
        'social_linkedin',
        'social_twitter',
        'social_youtube',

        // Status
        'maintenance_mode',
        'maintenance_message'
      ]
    });

    if (!settings) {
      throw new NotFoundError('Configurações da empresa não encontradas');
    }

    return settings;
  }

  /**
   * Buscar configurações completas (PRIVADO - apenas admin)
   */
  async getFullSettings() {
    const settings = await models.CompanySettings.findOne({
      where: { is_active: true }
    });

    if (!settings) {
      throw new NotFoundError('Configurações da empresa não encontradas');
    }

    return settings;
  }

  /**
   * Atualizar configurações (PRIVADO - apenas admin)
   */
  async updateSettings(data) {
    const settings = await models.CompanySettings.findOne({
      where: { is_active: true }
    });

    if (!settings) {
      throw new NotFoundError('Configurações da empresa não encontradas');
    }

    // Validar CNPJ se estiver sendo alterado
    if (data.cnpj && data.cnpj !== settings.cnpj) {
      const existingCNPJ = await models.CompanySettings.findOne({
        where: { cnpj: data.cnpj }
      });

      if (existingCNPJ) {
        throw new BadRequestError('CNPJ já cadastrado');
      }
    }

    await settings.update(data);

    logger.info(`[CompanySettingsService] Configurações atualizadas`);

    return settings;
  }

  /**
   * Criar configurações iniciais (usado apenas no seeder)
   */
  async createSettings(data) {
    // Verificar se já existe
    const existing = await models.CompanySettings.findOne();
    if (existing) {
      throw new BadRequestError('Configurações já existem. Use update ao invés de create.');
    }

    const settings = await models.CompanySettings.create(data);

    logger.info(`[CompanySettingsService] Configurações iniciais criadas`);

    return settings;
  }
}

export default new CompanySettingsService();
