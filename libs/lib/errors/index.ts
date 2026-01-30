export type ErrorCode =
  | 'NOT_FOUND'
  | 'ALREADY_EXISTS'
  | 'INVALID_ARGUMENT'
  | 'INTERNAL'
  | 'UNAUTHORIZED'

export class AppError extends Error {
  readonly code: ErrorCode

  constructor(message: string, code: ErrorCode) {
    super(message)
    this.name = 'AppError'
    this.code = code
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code
    }
  }
}

export function notFound(message: string): AppError {
  return new AppError(message, 'NOT_FOUND')
}

export function alreadyExists(message: string): AppError {
  return new AppError(message, 'ALREADY_EXISTS')
}

export function invalidArgument(message: string): AppError {
  return new AppError(message, 'INVALID_ARGUMENT')
}

export function internalError(message: string): AppError {
  return new AppError(message, 'INTERNAL')
}

export function unauthorized(message: string): AppError {
  return new AppError(message, 'UNAUTHORIZED')
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError
}
