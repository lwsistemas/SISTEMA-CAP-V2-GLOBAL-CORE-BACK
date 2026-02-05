/**
 * FormulaEngine
 *
 * 🎯 RESPONSABILIDADE: Transformação de dados e construção de payload
 *
 * ✅ PODE:
 * - Aplicar transformações (uppercase, lowercase, etc)
 * - Construir payload a partir de template
 * - Validar estrutura de dados
 * - Substituir placeholders
 * - Funções puras
 *
 * ❌ NÃO PODE:
 * - Acessar banco de dados
 * - Fazer HTTP requests
 * - Importar Repository/Service
 * - Side effects
 *
 * 📚 Referência: ARCHITECTURE-CLEAN-PATTERN.md
 */

class FormulaEngine {
  /**
   * Lista de transformações permitidas (whitelist)
   */
  ALLOWED_TRANSFORMS = [
    'uppercase',
    'lowercase',
    'trim',
    'capitalize',
    'digits_only',
    'remove_spaces',
    'remove_special_chars',
    'format_phone',
    'format_cpf'
  ];

  /**
   * Constrói payload final aplicando template e transformações
   * @param {Object} formula - Fórmula com template e rules
   * @param {Object} sourceData - Dados de origem (event payload)
   * @returns {Object} Payload construído
   */
  buildPayload(formula, sourceData) {
    if (!formula || !formula.payload_template) {
      throw new Error('Formula with payload_template is required');
    }

    // 1. Clona template
    const payload = JSON.parse(JSON.stringify(formula.payload_template));

    // 2. Substitui placeholders
    const withPlaceholders = this._replacePlaceholders(payload, sourceData);

    // 3. Aplica transformações (se houver)
    if (formula.rules && formula.rules.transforms) {
      return this._applyTransforms(withPlaceholders, formula.rules.transforms);
    }

    return withPlaceholders;
  }

  /**
   * Substitui placeholders do tipo {{field_name}} com valores reais
   * @param {Object} template - Template com placeholders
   * @param {Object} data - Dados de origem
   * @returns {Object} Template com valores substituídos
   * @private
   */
  _replacePlaceholders(template, data) {
    const json = JSON.stringify(template);

    // Substitui todos os {{field_name}} por valores reais
    const replaced = json.replace(/\{\{([^}]+)\}\}/g, (match, path) => {
      const value = this._getNestedValue(data, path.trim());

      // Se valor não existe, mantém placeholder
      if (value === undefined || value === null) {
        return match;
      }

      // Se valor é string, mantém aspas no JSON
      if (typeof value === 'string') {
        return JSON.stringify(value);
      }

      return value;
    });

    return JSON.parse(replaced);
  }

  /**
   * Obtém valor de propriedade aninhada (ex: "client.email")
   * @param {Object} obj - Objeto
   * @param {String} path - Caminho (ex: "client.email")
   * @returns {*} Valor encontrado ou undefined
   * @private
   */
  _getNestedValue(obj, path) {
    return path.split('.').reduce((current, key) => {
      return current?.[key];
    }, obj);
  }

  /**
   * Aplica transformações definidas nas rules
   * @param {Object} payload - Payload
   * @param {Object} transforms - { field: ['transform1', 'transform2'] }
   * @returns {Object} Payload transformado
   * @private
   */
  _applyTransforms(payload, transforms) {
    const result = { ...payload };

    for (const [field, transformList] of Object.entries(transforms)) {
      const value = this._getNestedValue(result, field);

      if (value !== undefined && value !== null) {
        let transformed = value;

        for (const transformName of transformList) {
          transformed = this._applyTransform(transformed, transformName);
        }

        this._setNestedValue(result, field, transformed);
      }
    }

    return result;
  }

  /**
   * Aplica transformação individual
   * @param {*} value - Valor
   * @param {String} transformName - Nome da transformação
   * @returns {*} Valor transformado
   * @private
   */
  _applyTransform(value, transformName) {
    // Valida se transformação é permitida
    if (!this.ALLOWED_TRANSFORMS.includes(transformName)) {
      throw new Error(`Transform '${transformName}' is not allowed`);
    }

    // Se valor não é string, retorna sem transformar
    if (typeof value !== 'string') {
      return value;
    }

    switch (transformName) {
      case 'uppercase':
        return value.toUpperCase();

      case 'lowercase':
        return value.toLowerCase();

      case 'trim':
        return value.trim();

      case 'capitalize':
        return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();

      case 'digits_only':
        return value.replace(/\D/g, '');

      case 'remove_spaces':
        return value.replace(/\s+/g, '');

      case 'remove_special_chars':
        return value.replace(/[^a-zA-Z0-9\s]/g, '');

      case 'format_phone':
        return this._formatPhone(value);

      case 'format_cpf':
        return this._formatCPF(value);

      default:
        return value;
    }
  }

  /**
   * Define valor em propriedade aninhada
   * @param {Object} obj - Objeto
   * @param {String} path - Caminho (ex: "client.email")
   * @param {*} value - Valor
   * @private
   */
  _setNestedValue(obj, path, value) {
    const keys = path.split('.');
    const lastKey = keys.pop();
    const target = keys.reduce((current, key) => {
      if (!current[key]) current[key] = {};
      return current[key];
    }, obj);
    target[lastKey] = value;
  }

  /**
   * Formata telefone brasileiro
   * @param {String} phone - Telefone
   * @returns {String} Telefone formatado
   * @private
   */
  _formatPhone(phone) {
    const digits = phone.replace(/\D/g, '');

    if (digits.length === 11) {
      // (11) 99999-9999
      return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
    } else if (digits.length === 10) {
      // (11) 9999-9999
      return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    }

    return phone;
  }

  /**
   * Formata CPF
   * @param {String} cpf - CPF
   * @returns {String} CPF formatado
   * @private
   */
  _formatCPF(cpf) {
    const digits = cpf.replace(/\D/g, '');

    if (digits.length === 11) {
      // 123.456.789-00
      return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
    }

    return cpf;
  }

  /**
   * Valida estrutura da fórmula
   * @param {Object} formula - Fórmula
   * @returns {Object} { valid: boolean, errors: Array }
   */
  validateFormula(formula) {
    const errors = [];

    if (!formula) {
      errors.push('Formula is required');
      return { valid: false, errors };
    }

    if (!formula.payload_template) {
      errors.push('payload_template is required');
    }

    // Valida se payload_template é um objeto válido
    if (formula.payload_template && typeof formula.payload_template !== 'object') {
      errors.push('payload_template must be an object');
    }

    // Valida tamanho do payload (máx 100KB)
    const payloadSize = JSON.stringify(formula.payload_template || {}).length;
    if (payloadSize > 100 * 1024) {
      errors.push(`payload_template too large: ${payloadSize} bytes (max 100KB)`);
    }

    // Valida profundidade do payload (máx 10 níveis)
    const depth = this._getObjectDepth(formula.payload_template);
    if (depth > 10) {
      errors.push(`payload_template too deep: ${depth} levels (max 10)`);
    }

    // Valida transforms (se houver)
    if (formula.rules && formula.rules.transforms) {
      const transformErrors = this._validateTransforms(formula.rules.transforms);
      errors.push(...transformErrors);
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Valida transformações
   * @param {Object} transforms - { field: ['transform1'] }
   * @returns {Array} Lista de erros
   * @private
   */
  _validateTransforms(transforms) {
    const errors = [];

    if (typeof transforms !== 'object') {
      errors.push('transforms must be an object');
      return errors;
    }

    for (const [field, transformList] of Object.entries(transforms)) {
      if (!Array.isArray(transformList)) {
        errors.push(`transforms['${field}'] must be an array`);
        continue;
      }

      for (const transform of transformList) {
        if (!this.ALLOWED_TRANSFORMS.includes(transform)) {
          errors.push(`Transform '${transform}' is not allowed. Allowed: ${this.ALLOWED_TRANSFORMS.join(', ')}`);
        }
      }
    }

    return errors;
  }

  /**
   * Calcula profundidade de um objeto
   * @param {Object} obj - Objeto
   * @param {Number} currentDepth - Profundidade atual
   * @returns {Number} Profundidade máxima
   * @private
   */
  _getObjectDepth(obj, currentDepth = 1) {
    if (typeof obj !== 'object' || obj === null) {
      return currentDepth;
    }

    const depths = Object.values(obj).map(value => {
      return this._getObjectDepth(value, currentDepth + 1);
    });

    return depths.length > 0 ? Math.max(...depths) : currentDepth;
  }

  /**
   * Extrai placeholders de um template
   * @param {Object} template - Template
   * @returns {Array} Lista de placeholders (ex: ['client.name', 'client.email'])
   */
  extractPlaceholders(template) {
    const json = JSON.stringify(template);
    const matches = json.matchAll(/\{\{([^}]+)\}\}/g);

    const placeholders = [];
    for (const match of matches) {
      placeholders.push(match[1].trim());
    }

    return [...new Set(placeholders)]; // Remove duplicatas
  }

  /**
   * Valida se todos os placeholders podem ser resolvidos
   * @param {Object} template - Template com placeholders
   * @param {Object} data - Dados disponíveis
   * @returns {Object} { valid: boolean, missing: Array }
   */
  validatePlaceholders(template, data) {
    const placeholders = this.extractPlaceholders(template);
    const missing = [];

    for (const placeholder of placeholders) {
      const value = this._getNestedValue(data, placeholder);
      if (value === undefined || value === null) {
        missing.push(placeholder);
      }
    }

    return {
      valid: missing.length === 0,
      missing
    };
  }

  /**
   * Testa fórmula com dados de exemplo
   * @param {Object} formula - Fórmula
   * @param {Object} sampleData - Dados de exemplo
   * @returns {Object} { success: boolean, payload: Object, error: String }
   */
  testFormula(formula, sampleData) {
    try {
      // 1. Valida fórmula
      const validation = this.validateFormula(formula);
      if (!validation.valid) {
        return {
          success: false,
          error: validation.errors.join(', ')
        };
      }

      // 2. Valida placeholders
      const placeholderCheck = this.validatePlaceholders(
        formula.payload_template,
        sampleData
      );

      if (!placeholderCheck.valid) {
        return {
          success: false,
          error: `Missing placeholders: ${placeholderCheck.missing.join(', ')}`
        };
      }

      // 3. Constrói payload
      const payload = this.buildPayload(formula, sampleData);

      return {
        success: true,
        payload
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

export default new FormulaEngine();
