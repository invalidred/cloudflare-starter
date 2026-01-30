import type { AppError } from '@starter/lib/errors'
import type { Result } from '@starter/lib/result'
import type { ServiceResponse } from '@starter/lib/serviceMetadata'

export async function unwrapServiceResponse<T>(
  resultPromise: Promise<Result<ServiceResponse<T>, AppError>>
): Promise<T> {
  const result = await resultPromise

  if (!result.ok) {
    const error = result.error
    throw new Error(error.message)
  }

  return result.value.data
}

export function makeCorsHeaders(request: Request): Headers {
  const origin = request.headers.get('origin') || '*'
  const headers = new Headers()

  headers.set('Access-Control-Allow-Origin', origin)
  headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  headers.set('Access-Control-Allow-Credentials', 'true')
  headers.set('Access-Control-Max-Age', '86400')

  return headers
}
