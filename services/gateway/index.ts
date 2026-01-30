import { RPCHandler } from '@orpc/server/fetch'
import { createServiceLogger } from '@starter/lib/logging'
import { generateRequestId, generateTraceId } from '@starter/lib/serviceMetadata'
import type { Env } from './env.ts'
import { router } from './routers/index.ts'
import { makeCorsHeaders } from './utils.ts'

const rpcHandler = new RPCHandler(router)

async function warmupServices(env: Env): Promise<void> {
  await Promise.all([env.USERS_SERVICE.fetch('https://internal/health')])
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    // Health check - also warms up downstream services
    if (url.pathname === '/health') {
      await warmupServices(env)
      return new Response('ok', { status: 200 })
    }

    // CORS handling
    const corsHeaders = makeCorsHeaders(request)
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders })
    }

    // Create request context
    const requestId = request.headers.get('x-request-id') || generateRequestId()
    const traceId = request.headers.get('x-trace-id') || generateTraceId()
    const logger = createServiceLogger(env, 'gateway').child({ requestId, traceId })

    logger.info('Incoming request', { method: request.method, path: url.pathname })

    try {
      // Handle RPC requests
      const { matched, response } = await rpcHandler.handle(request, {
        prefix: '/rpc',
        context: {
          env,
          request,
          logger,
          requestId,
          traceId,
          responseHeaders: new Headers()
        }
      })

      if (matched) {
        // Add CORS headers to response
        for (const [key, value] of corsHeaders.entries()) {
          response.headers.set(key, value)
        }
        return response
      }
    } catch (error) {
      logger.error('RPC handler error', error)
      return new Response(JSON.stringify({ error: 'Internal Server Error' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json', ...Object.fromEntries(corsHeaders) }
      })
    }

    return new Response('Not Found', { status: 404, headers: corsHeaders })
  },

  // Scheduled handler to keep workers warm
  async scheduled(
    _controller: ScheduledController,
    env: Env,
    ctx: ExecutionContext
  ): Promise<void> {
    ctx.waitUntil(warmupServices(env))
  }
}
