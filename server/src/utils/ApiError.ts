export type ErrorDetails = unknown;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ErrorDetails;

  constructor(status: number, code: string, message: string, details?: ErrorDetails) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static badRequest(message: string, details?: ErrorDetails, code = 'BAD_REQUEST') {
    return new ApiError(400, code, message, details);
  }

  static unauthorized(message = 'Authentication is required.', code = 'AUTH_REQUIRED') {
    return new ApiError(401, code, message);
  }

  static forbidden(message = 'You do not have permission to do that.', code = 'FORBIDDEN') {
    return new ApiError(403, code, message);
  }

  static notFound(message = 'The requested resource was not found.', code = 'NOT_FOUND') {
    return new ApiError(404, code, message);
  }

  static conflict(message: string, details?: ErrorDetails, code = 'CONFLICT') {
    return new ApiError(409, code, message, details);
  }

  static unprocessable(message: string, details?: ErrorDetails, code = 'UNPROCESSABLE') {
    return new ApiError(422, code, message, details);
  }
}
