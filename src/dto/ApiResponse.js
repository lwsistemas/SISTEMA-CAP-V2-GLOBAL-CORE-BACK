export class ApiResponse {
  constructor(statusCode, data, message = 'Sucesso') {
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;
    this.success = statusCode < 400;
    this.timestamp = new Date().toISOString();
  }

  static success(res, data, message = 'Sucesso', statusCode = 200) {
    return res.status(statusCode).json(new ApiResponse(statusCode, data, message));
  }

  static created(res, data, message = 'Criado com sucesso') {
    return res.status(201).json(new ApiResponse(201, data, message));
  }

  static noContent(res) {
    return res.status(204).send();
  }

  static paginated(res, data, pagination, message = 'Sucesso') {
    return res.status(200).json({
      statusCode: 200,
      message,
      data,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total: pagination.total,
        totalPages: Math.ceil(pagination.total / pagination.limit),
      },
      success: true,
      timestamp: new Date().toISOString(),
    });
  }
}
