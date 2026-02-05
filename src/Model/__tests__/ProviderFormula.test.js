import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import ProviderFormula from '../ProviderFormula.js';
import ProviderIntegration from '../ProviderIntegration.js';
import sequelize from '../../database/index.js';

describe('ProviderFormula Model', () => {
  let testProvider;

  beforeAll(async () => {
    await sequelize.authenticate();

    // Criar provider para testes
    testProvider = await ProviderIntegration.create({
      brand_id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Test Provider for Formulas',
      endpoint: 'https://api.example.com/test'
    });
  });

  afterAll(async () => {
    await ProviderFormula.destroy({ where: {}, force: true });
    await ProviderIntegration.destroy({ where: {}, force: true });
    await sequelize.close();
  });

  describe('JSON Serialization', () => {
    test('deve serializar/deserializar payload_template', async () => {
      const template = {
        customer: {
          name: '{{lead.name}}',
          email: '{{lead.email}}'
        }
      };

      const formula = await ProviderFormula.create({
        provider_id: testProvider.id,
        version: 1,
        payload_template: template
      });

      const found = await ProviderFormula.findByPk(formula.id);

      expect(found.payload_template).toEqual(template);
      expect(typeof found.payload_template).toBe('object');
    });

    test('deve serializar/deserializar rules', async () => {
      const rules = {
        transform: {
          'customer.phone': ['digits_only']
        },
        required: ['customer.email']
      };

      const formula = await ProviderFormula.create({
        provider_id: testProvider.id,
        version: 2,
        payload_template: {},
        rules
      });

      const found = await ProviderFormula.findByPk(formula.id);

      expect(found.rules).toEqual(rules);
      expect(typeof found.rules).toBe('object');
    });
  });

  describe('Validations', () => {
    test('deve rejeitar payload_template muito grande (>100KB)', async () => {
      const hugeTemplate = {
        data: 'x'.repeat(101000) // > 100KB
      };

      const formula = ProviderFormula.build({
        provider_id: testProvider.id,
        version: 10,
        payload_template: hugeTemplate
      });

      await expect(formula.validate()).rejects.toThrow('Payload template too large');
    });

    test('deve rejeitar payload_template muito profundo (>10 níveis)', async () => {
      const deepTemplate = { a: { b: { c: { d: { e: { f: { g: { h: { i: { j: { k: {} } } } } } } } } } } };

      const formula = ProviderFormula.build({
        provider_id: testProvider.id,
        version: 11,
        payload_template: deepTemplate
      });

      await expect(formula.validate()).rejects.toThrow('too deeply nested');
    });

    test('deve rejeitar transform não permitido', async () => {
      const rules = {
        transform: {
          'field': ['eval'] // NOT ALLOWED
        }
      };

      const formula = ProviderFormula.build({
        provider_id: testProvider.id,
        version: 12,
        payload_template: {},
        rules
      });

      await expect(formula.validate()).rejects.toThrow('Transform not allowed: eval');
    });

    test('deve aceitar transforms permitidos', async () => {
      const allowedTransforms = [
        'lowercase', 'uppercase', 'trim',
        'digits_only', 'remove_spaces', 'truncate',
        'to_boolean', 'to_number', 'to_string'
      ];

      const rules = {
        transform: {
          'field1': ['lowercase'],
          'field2': ['uppercase', 'trim'],
          'field3': ['digits_only']
        }
      };

      const formula = ProviderFormula.build({
        provider_id: testProvider.id,
        version: 13,
        payload_template: {},
        rules
      });

      await expect(formula.validate()).resolves.toBeTruthy();
    });

    test('deve rejeitar rule key inválida', async () => {
      const rules = {
        invalid_key: 'value'
      };

      const formula = ProviderFormula.build({
        provider_id: testProvider.id,
        version: 14,
        payload_template: {},
        rules
      });

      await expect(formula.validate()).rejects.toThrow('Invalid rule key: invalid_key');
    });
  });

  describe('Versioning', () => {
    test('deve criar múltiplas versões', async () => {
      await ProviderFormula.bulkCreate([
        {
          provider_id: testProvider.id,
          version: 1,
          payload_template: { v: 1 },
          active: false
        },
        {
          provider_id: testProvider.id,
          version: 2,
          payload_template: { v: 2 },
          active: false
        },
        {
          provider_id: testProvider.id,
          version: 3,
          payload_template: { v: 3 },
          active: true
        }
      ]);

      const versions = await ProviderFormula.findAll({
        where: { provider_id: testProvider.id },
        order: [['version', 'ASC']]
      });

      expect(versions.length).toBeGreaterThanOrEqual(3);
      expect(versions[versions.length - 1].version).toBe(3);
      expect(versions[versions.length - 1].active).toBe(true);
    });

    test('deve buscar apenas versão ativa', async () => {
      const activeFormula = await ProviderFormula.findOne({
        where: {
          provider_id: testProvider.id,
          active: true
        }
      });

      expect(activeFormula).toBeTruthy();
      expect(activeFormula.active).toBe(true);
    });

    test('deve garantir unicidade de (provider_id + version)', async () => {
      await ProviderFormula.create({
        provider_id: testProvider.id,
        version: 100,
        payload_template: {}
      });

      await expect(
        ProviderFormula.create({
          provider_id: testProvider.id,
          version: 100,
          payload_template: {}
        })
      ).rejects.toThrow();
    });
  });
});
