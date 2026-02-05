export const HTTP_STATUS = {
  // Success
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,

  // Client Errors
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,

  // Server Errors
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
};

export const HTTP_MESSAGES = {
  [HTTP_STATUS.OK]: 'Sucesso',
  [HTTP_STATUS.CREATED]: 'Criado com sucesso',
  [HTTP_STATUS.NO_CONTENT]: 'Sem conteúdo',
  [HTTP_STATUS.BAD_REQUEST]: 'Requisição inválida',
  [HTTP_STATUS.UNAUTHORIZED]: 'Não autorizado',
  [HTTP_STATUS.FORBIDDEN]: 'Acesso negado',
  [HTTP_STATUS.NOT_FOUND]: 'Não encontrado',
  [HTTP_STATUS.CONFLICT]: 'Conflito de dados',
  [HTTP_STATUS.UNPROCESSABLE_ENTITY]: 'Entidade não processável',
  [HTTP_STATUS.INTERNAL_SERVER_ERROR]: 'Erro interno do servidor',
};
