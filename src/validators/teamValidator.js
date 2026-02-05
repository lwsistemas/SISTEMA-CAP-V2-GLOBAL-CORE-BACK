import Joi from 'joi';

export const teamValidators = {
  // Validação para criar time
  createTeam: {
    body: Joi.object({
      name: Joi.string().min(3).max(100).required().messages({
        'string.empty': 'Nome do time é obrigatório',
        'string.min': 'Nome deve ter no mínimo 3 caracteres',
        'string.max': 'Nome deve ter no máximo 100 caracteres',
      }),
      description: Joi.string().allow('', null).optional(),
      manager_id: Joi.number().integer().positive().optional().allow(null).messages({
        'number.base': 'ID do gerente deve ser um número',
        'number.positive': 'ID do gerente deve ser positivo',
      }),
      status: Joi.string().valid('active', 'inactive').optional().messages({
        'any.only': 'Status deve ser "active" ou "inactive"',
      }),
      target_monthly: Joi.number().precision(2).positive().optional().allow(null).messages({
        'number.base': 'Meta mensal deve ser um número',
        'number.positive': 'Meta mensal deve ser positiva',
      }),
      metadata: Joi.object().optional(),
    }),
  },

  // Validação para atualizar time
  updateTeam: {
    params: Joi.object({
      id: Joi.number().integer().positive().required().messages({
        'number.base': 'ID deve ser um número',
        'number.positive': 'ID deve ser positivo',
      }),
    }),
    body: Joi.object({
      name: Joi.string().min(3).max(100).optional(),
      description: Joi.string().allow('', null).optional(),
      manager_id: Joi.number().integer().positive().optional().allow(null),
      status: Joi.string().valid('active', 'inactive').optional(),
      target_monthly: Joi.number().precision(2).positive().optional().allow(null),
      metadata: Joi.object().optional(),
    }),
  },

  // Validação para buscar por ID
  getTeamById: {
    params: Joi.object({
      id: Joi.number().integer().positive().required().messages({
        'number.base': 'ID deve ser um número',
        'number.positive': 'ID deve ser positivo',
      }),
    }),
  },

  // Validação para deletar
  deleteTeam: {
    params: Joi.object({
      id: Joi.number().integer().positive().required().messages({
        'number.base': 'ID deve ser um número',
        'number.positive': 'ID deve ser positivo',
      }),
    }),
  },

  // Validação para listagem com filtros
  listTeams: {
    query: Joi.object({
      page: Joi.number().integer().min(1).optional().default(1),
      limit: Joi.number().integer().min(1).max(100).optional().default(10),
      status: Joi.string().valid('active', 'inactive').optional(),
    }),
  },
};
