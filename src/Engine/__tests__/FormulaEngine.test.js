/**
 * Testes para FormulaEngine
 *
 * Executar: npm test
 */

const FormulaEngine = require('../FormulaEngine');

describe('FormulaEngine', () => {
  describe('resolvePlaceholders', () => {
    test('deve substituir placeholders simples', () => {
      const template = {
        name: '{{lead.name}}',
        email: '{{lead.email}}'
      };

      const context = {
        lead: {
          name: 'João Silva',
          email: 'joao@example.com'
        }
      };

      const result = FormulaEngine.resolvePlaceholders(template, context);

      expect(result).toEqual({
        name: 'João Silva',
        email: 'joao@example.com'
      });
    });

    test('deve manter placeholders não encontrados', () => {
      const template = {
        name: '{{lead.name}}',
        idade: '{{lead.age}}'
      };

      const context = {
        lead: {
          name: 'João Silva'
        }
      };

      const result = FormulaEngine.resolvePlaceholders(template, context);

      expect(result).toEqual({
        name: 'João Silva',
        idade: '{{lead.age}}'
      });
    });

    test('deve resolver placeholders aninhados', () => {
      const template = {
        customer: {
          name: '{{lead.name}}',
          address: {
            city: '{{lead.city}}'
          }
        }
      };

      const context = {
        lead: {
          name: 'João Silva',
          city: 'São Paulo'
        }
      };

      const result = FormulaEngine.resolvePlaceholders(template, context);

      expect(result).toEqual({
        customer: {
          name: 'João Silva',
          address: {
            city: 'São Paulo'
          }
        }
      });
    });
  });

  describe('applyTransforms', () => {
    test('deve aplicar transform lowercase', () => {
      const payload = {
        name: 'JOÃO SILVA'
      };

      const transforms = {
        name: ['lowercase']
      };

      const result = FormulaEngine.applyTransforms(payload, transforms);

      expect(result.name).toBe('joão silva');
    });

    test('deve aplicar transform uppercase', () => {
      const payload = {
        name: 'joão silva'
      };

      const transforms = {
        name: ['uppercase']
      };

      const result = FormulaEngine.applyTransforms(payload, transforms);

      expect(result.name).toBe('JOÃO SILVA');
    });

    test('deve aplicar transform digits_only', () => {
      const payload = {
        phone: '(11) 98765-4321',
        cpf: '123.456.789-00'
      };

      const transforms = {
        phone: ['digits_only'],
        cpf: ['digits_only']
      };

      const result = FormulaEngine.applyTransforms(payload, transforms);

      expect(result.phone).toBe('11987654321');
      expect(result.cpf).toBe('12345678900');
    });

    test('deve aplicar múltiplos transforms em sequência', () => {
      const payload = {
        name: '  JOÃO SILVA  '
      };

      const transforms = {
        name: ['trim', 'lowercase']
      };

      const result = FormulaEngine.applyTransforms(payload, transforms);

      expect(result.name).toBe('joão silva');
    });

    test('deve lançar erro para transform não permitido', () => {
      const payload = { name: 'João' };
      const transforms = { name: ['eval'] };

      expect(() => {
        FormulaEngine.applyTransforms(payload, transforms);
      }).toThrow('Transform not allowed: eval');
    });

    test('deve aplicar transform em campos aninhados', () => {
      const payload = {
        customer: {
          document: '123.456.789-00'
        }
      };

      const transforms = {
        'customer.document': ['digits_only']
      };

      const result = FormulaEngine.applyTransforms(payload, transforms);

      expect(result.customer.document).toBe('12345678900');
    });
  });

  describe('applyDefaults', () => {
    test('deve aplicar valor default para campo vazio', () => {
      const payload = {
        name: '',
        email: 'joao@example.com'
      };

      const defaults = {
        name: 'Unknown'
      };

      const result = FormulaEngine.applyDefaults(payload, defaults);

      expect(result.name).toBe('Unknown');
      expect(result.email).toBe('joao@example.com');
    });

    test('não deve sobrescrever valores existentes', () => {
      const payload = {
        name: 'João Silva'
      };

      const defaults = {
        name: 'Unknown'
      };

      const result = FormulaEngine.applyDefaults(payload, defaults);

      expect(result.name).toBe('João Silva');
    });
  });

  describe('validateRequired', () => {
    test('deve passar se todos os campos obrigatórios existem', () => {
      const payload = {
        name: 'João Silva',
        email: 'joao@example.com'
      };

      const required = ['name', 'email'];

      expect(() => {
        FormulaEngine.validateRequired(payload, required);
      }).not.toThrow();
    });

    test('deve lançar erro se campo obrigatório está vazio', () => {
      const payload = {
        name: '',
        email: 'joao@example.com'
      };

      const required = ['name', 'email'];

      expect(() => {
        FormulaEngine.validateRequired(payload, required);
      }).toThrow('Required fields missing: name');
    });

    test('deve lançar erro para múltiplos campos faltando', () => {
      const payload = {
        name: ''
      };

      const required = ['name', 'email', 'phone'];

      expect(() => {
        FormulaEngine.validateRequired(payload, required);
      }).toThrow('Required fields missing: name, email, phone');
    });
  });

  describe('build (integração completa)', () => {
    test('deve processar payload completo com todas as regras', () => {
      const template = {
        customer: {
          name: '{{lead.name}}',
          email: '{{lead.email}}',
          phone: '{{lead.phone}}',
          document: '{{lead.cpf}}'
        },
        source: '{{event.type}}'
      };

      const rules = {
        transform: {
          'customer.phone': ['digits_only'],
          'customer.document': ['digits_only'],
          'customer.name': ['trim', 'uppercase']
        },
        defaults: {
          source: 'unknown'
        },
        required: ['customer.email', 'customer.phone']
      };

      const context = {
        lead: {
          name: '  joão silva  ',
          email: 'joao@example.com',
          phone: '(11) 98765-4321',
          cpf: '123.456.789-00'
        },
        event: {
          type: 'lead.captured'
        }
      };

      const result = FormulaEngine.build({ template, rules, context });

      expect(result).toEqual({
        customer: {
          name: 'JOÃO SILVA',
          email: 'joao@example.com',
          phone: '11987654321',
          document: '12345678900'
        },
        source: 'lead.captured'
      });
    });

    test('deve lançar erro se campo obrigatório está faltando', () => {
      const template = {
        email: '{{lead.email}}'
      };

      const rules = {
        required: ['email', 'phone']
      };

      const context = {
        lead: {
          email: 'joao@example.com'
        }
      };

      expect(() => {
        FormulaEngine.build({ template, rules, context });
      }).toThrow('Required fields missing: phone');
    });
  });
});
