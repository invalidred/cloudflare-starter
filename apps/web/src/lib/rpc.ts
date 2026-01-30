import { createORPCClient } from '@orpc/client'
import { RPCLink } from '@orpc/client/fetch'
import type { RouterClient } from '@orpc/server'
import type { router } from '@starter/gateway/routers/index.ts'

const orpcBaseUrl =
  import.meta.env.VITE_ORPC_URL ||
  (typeof location !== 'undefined'
    ? `${location.protocol}//${location.hostname}:8790/rpc`
    : 'http://localhost:8790/rpc')

// Create the RPC link
const link = new RPCLink({
  url: orpcBaseUrl,
  fetch: async (request, init) => {
    const response = await fetch(request, {
      ...init,
      credentials: 'include'
    })
    return response
  }
})

// Create the oRPC client - typed to match the gateway router
export const client: RouterClient<typeof router> = createORPCClient(link)

// Re-export ORPCError for error handling in components
export { ORPCError } from '@orpc/client'
