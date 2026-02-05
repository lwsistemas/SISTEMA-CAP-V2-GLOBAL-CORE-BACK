import { ValidationError } from '../exceptions/ApiError.js';

/**
 * Middleware de Validação usando Joi
 *
 * @param {Object} schema - Schema Joi para validação
 * @param {String} property - Propriedade a ser validada (body, query, params)
 */
export const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));

      const errorMessage = error.details
        .map((detail) => detail.message)
        .join(', ');

      throw new ValidationError(errorMessage, errors);
    }

    // Substituir com valores validados e sanitizados
    req[property] = value;

    next();
  };
};
