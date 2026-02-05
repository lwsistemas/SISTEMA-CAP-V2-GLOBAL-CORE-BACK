import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import ProviderIntegration from '../ProviderIntegration.js';
import sequelize from '../../database/index.js';

describe('ProviderIntegration Model', () => {
  beforeAll(async () => {
    await sequelize.authenticate();
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('Validations', () => {
    test('deve validar endpoint HTTPS', async () => {
      const integration = ProviderIntegration.build({
        brand_id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Test Integration',
        endpoint: 'http://insecure.com/api',
        method: 'POST',
        auth_type: 'none'
      });

      await expect(integration.validate()).rejects.toThrow('Endpoint must use HTTPS');
    });

    test('deve bloquear localhost', async () => {
      const integration = ProviderIntegration.build({
        brand_id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Test Integration',
        endpoint: 'https://localhost:3000/api',
        method: 'POST',
        auth_type: 'none'
      });

      await expect(integration.validate()).rejects.toThrow('Localhost endpoints are not allowed');
    });

    test('deve aceitar endpoint válido', async () => {
      const integration = ProviderIntegration.build({
        brand_id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Test Integration',
        endpoint: 'https://api.example.com/leads',
        method: 'POST',
        auth_type: 'none'
      });

      await expect(integration.validate()).resolves.toBeTruthy();
    });

    test('deve validar rate_limit (min: 1, max: 10000)', async () => {
      const integration1 = ProviderIntegration.build({
        brand_id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Test',
        endpoint: 'https://api.example.com',
        rate_limit: 0
      });

      await expect(integration1.validate()).rejects.toThrow();

      const integration2 = ProviderIntegration.build({
        brand_id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Test',
        endpoint: 'https://api.example.com',
        rate_limit: 10001
      });

      await expect(integration2.validate()).rejects.toThrow();
    });
  });

  describe('Encryption', () => {
    test('deve criptografar auth_config ao salvar', () => {
      const authConfig = { token: 'secret-token-123' };

      const encrypted = ProviderIntegration.encryptAuthConfig(authConfig);

      expect(encrypted).toBeTruthy();
      expect(encrypted).not.toContain('secret-token-123');
      expect(encrypted).toContain(':'); // IV:encrypted format
    });

    test('deve descriptografar auth_config ao ler', () => {
      const authConfig = { token: 'secret-token-123', type: 'bearer' };

      const encrypted = ProviderIntegration.encryptAuthConfig(authConfig);
      const decrypted = ProviderIntegration.decryptAuthConfig(encrypted);

      expect(decrypted).toEqual(authConfig);
    });

    test('deve retornar null para auth_config inválido', () => {
      const result = ProviderIntegration.decryptAuthConfig('invalid-data');
      expect(result).toBeNull();
    });
  });

  describe('CRUD Operations', () => {
    let createdIntegration;

    test('deve criar integração', async () => {
      createdIntegration = await ProviderIntegration.create({
        brand_id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Test CRUD Integration',
        endpoint: 'https://api.example.com/test',
        method: 'POST',
        auth_type: 'bearer',
        auth_config: { token: 'test-token' },
        rate_limit: 60,
        batch_size: 1,
        timeout_ms: 5000
      });

      expect(createdIntegration.id).toBeTruthy();
      expect(createdIntegration.name).toBe('Test CRUD Integration');
      expect(createdIntegration.active).toBe(true);
    });

    test('deve ler integração e descriptografar auth_config', async () => {
      const found = await ProviderIntegration.findByPk(createdIntegration.id);

      expect(found).toBeTruthy();
      expect(found.auth_config).toEqual({ token: 'test-token' });
    });

    test('deve atualizar integração', async () => {
      await createdIntegration.update({
        name: 'Updated Integration',
        rate_limit: 120
      });

      const updated = await ProviderIntegration.findByPk(createdIntegration.id);

      expect(updated.name).toBe('Updated Integration');
      expect(updated.rate_limit).toBe(120);
    });

    test('deve deletar integração', async () => {
      await createdIntegration.destroy();

      const deleted = await ProviderIntegration.findByPk(createdIntegration.id);
      expect(deleted).toBeNull();
    });
  });

  describe('Queries', () => {
    beforeAll(async () => {
      // Limpar dados de teste
      await ProviderIntegration.destroy({ where: {}, force: true });

      // Criar dados de teste
      await ProviderIntegration.bulkCreate([
        {
          brand_id: '111e4567-e89b-12d3-a456-426614174000',
          name: 'Active Integration 1',
          endpoint: 'https://api1.example.com',
          active: true
        },
        {
          brand_id: '111e4567-e89b-12d3-a456-426614174000',
          name: 'Active Integration 2',
          endpoint: 'https://api2.example.com',
          active: true
        },
        {
          brand_id: '111e4567-e89b-12d3-a456-426614174000',
          name: 'Inactive Integration',
          endpoint: 'https://api3.example.com',
          active: false
        },
        {
          brand_id: '222e4567-e89b-12d3-a456-426614174000',
          name: 'Other Brand Integration',
          endpoint: 'https://api4.example.com',
          active: true
        }
      ]);
    });

    test('deve buscar apenas integrações ativas', async () => {
      const actives = await ProviderIntegration.findAll({
        where: { active: true }
      });

      expect(actives.length).toBeGreaterThanOrEqual(3);
      actives.forEach(integration => {
        expect(integration.active).toBe(true);
      });
    });

    test('deve buscar integrações por brand_id', async () => {
      const brandIntegrations = await ProviderIntegration.findAll({
        where: { brand_id: '111e4567-e89b-12d3-a456-426614174000' }
      });

      expect(brandIntegrations.length).toBe(3);
    });

    test('deve buscar integrações ativas de uma brand', async () => {
      const actives = await ProviderIntegration.findAll({
        where: {
          brand_id: '111e4567-e89b-12d3-a456-426614174000',
          active: true
        }
      });

      expect(actives.length).toBe(2);
    });
  });
});
