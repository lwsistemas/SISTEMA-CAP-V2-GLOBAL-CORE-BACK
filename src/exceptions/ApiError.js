export class ApiError extends Error {
  constructor(statusCode, message, isOperational = true, stack = '') {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export class BadRequestError extends ApiError {
  constructor(message = 'Bad Request') {
    super(400, message);
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message = 'Não autorizado') {
    super(401, message);
  }
}

export class ForbiddenError extends ApiError {
  constructor(message = 'Acesso negado') {
    super(403, message);
  }
}

export class NotFoundError extends ApiError {
  constructor(message = 'Recurso não encontrado') {
    super(404, message);
  }
}

export class ConflictError extends ApiError {
  constructor(message = 'Conflito de dados') {
    super(409, message);
  }
}

export class ValidationError extends ApiError {
  constructor(message = 'Erro de validação', errors = []) {
    super(422, message);
    this.errors = errors;
  }
}

export class InternalServerError extends ApiError {
  constructor(message = 'Erro interno do servidor') {
    super(500, message);
  }
}
