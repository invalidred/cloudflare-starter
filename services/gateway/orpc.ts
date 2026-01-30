import { os } from '@orpc/server'
import type { Logger } from '@starter/lib/logging'
import type { Env } from './env.ts'

export interface InitialContext {
  env: Env
  request: Request
  logger: Logger
  requestId: string
  traceId: string
  responseHeaders: Headers
}

const base = os.$context<InitialContext>()

// Public procedure - no authentication required
export const publicProcedure = base

// Protected procedure - requires authentication
// Extend this with your auth logic
export const protectedProcedure = base.use(async ({ context, next }) => {
  // Example: Check for auth header
  const authHeader = context.request.headers.get('authorization')

  if (!authHeader) {
    throw new Error('Unauthorized')
  }

  // Add your auth verification logic here
  // const user = await verifyToken(authHeader)

  return next({
    context: {
      // viewer: user
    }
  })
})
