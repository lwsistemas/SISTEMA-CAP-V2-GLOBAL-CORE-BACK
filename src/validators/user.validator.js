import Joi from 'joi';

export const createUserSchema = Joi.object({
  full_name: Joi.string().min(3).max(150).required().messages({
    'string.empty': 'Nome completo é obrigatório',
    'string.min': 'Nome deve ter no mínimo 3 caracteres',
  }),
  social_name: Joi.string().max(150).optional(),
  gender: Joi.string().valid('Masculino', 'Feminino', 'Outro').optional(),
  birth_date: Joi.date().optional(),
  cpf: Joi.string().pattern(/^\d{3}\.\d{3}\.\d{3}-\d{2}$/).required().messages({
    'string.pattern.base': 'CPF inválido. Use o formato: 000.000.000-00',
  }),
  rg: Joi.string().max(30).optional(),
  email: Joi.string().email().required().messages({
    'string.email': 'Email inválido',
  }),
  phone: Joi.string().max(50).optional(),
  password: Joi.string().min(6).required().messages({
    'string.min': 'Senha deve ter no mínimo 6 caracteres',
  }),
  status: Joi.string().valid('active', 'inactive', 'blocked').optional(),
});

export const updateUserSchema = Joi.object({
  full_name: Joi.string().min(3).max(150).optional(),
  social_name: Joi.string().max(150).optional(),
  gender: Joi.string().valid('Masculino', 'Feminino', 'Outro').optional(),
  birth_date: Joi.date().optional(),
  phone: Joi.string().max(50).optional(),
  email: Joi.string().email().optional(),
  address_street: Joi.string().max(150).optional(),
  address_number: Joi.string().max(20).optional(),
  address_complement: Joi.string().max(100).optional(),
  address_neighborhood: Joi.string().max(100).optional(),
  address_city: Joi.string().max(100).optional(),
  address_state: Joi.string().length(2).optional(),
  address_zipcode: Joi.string().max(20).optional(),
  emergency_contact: Joi.string().max(150).optional(),
  emergency_phone: Joi.string().max(50).optional(),
}).min(1);

export const changePasswordSchema = Joi.object({
  oldPassword: Joi.string().required().messages({
    'string.empty': 'Senha atual é obrigatória',
  }),
  newPassword: Joi.string().min(6).required().messages({
    'string.empty': 'Nova senha é obrigatória',
    'string.min': 'Nova senha deve ter no mínimo 6 caracteres',
  }),
});
