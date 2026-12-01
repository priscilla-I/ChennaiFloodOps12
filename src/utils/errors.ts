/**
 * Base typed application error for Chennai-FloodOps.
 */
export class FloodOpsError extends Error {
  public readonly code: string;
  public readonly statusCode: number;

  constructor(message: string, code = 'FLOODOPS_ERROR', statusCode = 500) {
    super(message);
    this.name = 'FloodOpsError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Thrown when user input or uploaded metadata fails schema validation.
 */
export class ValidationError extends FloodOpsError {
  constructor(message: string) {
    super(message, 'VALIDATION_ERROR', 400);
    this.name = 'ValidationError';
  }
}

/**
 * Thrown when uploaded imagery violates MIME allowlist or size limits.
 */
export class FileValidationError extends FloodOpsError {
  constructor(message: string) {
    super(message, 'FILE_VALIDATION_ERROR', 400);
    this.name = 'FileValidationError';
  }
}

/**
 * Thrown when the server-side Gemini proxy returns an error or times out.
 */
export class ApiProxyError extends FloodOpsError {
  constructor(message: string, statusCode = 502, code = 'API_PROXY_ERROR') {
    super(message, code, statusCode);
    this.name = 'ApiProxyError';
  }
}

/**
 * Safely converts an unknown thrown value into a user-safe error message without leaking stack details.
 */
export function toSafeErrorMessage(error: unknown): string {
  if (error instanceof FloodOpsError) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message.slice(0, 200);
  }
  return 'An unexpected operational error occurred.';
}
