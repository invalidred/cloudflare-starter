import type { UserRpc } from '@starter/orpc-contracts'

const RPC_URL = import.meta.env.VITE_RPC_URL || '/rpc'

async function rpcCall<T>(path: string, input?: unknown): Promise<T> {
  const response = await fetch(`${RPC_URL}/${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: input ? JSON.stringify(input) : undefined
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }))
    throw new Error(error.message || 'Request failed')
  }

  return response.json()
}

export const api = {
  health: {
    hello: (input: { name: string }) => rpcCall<{ message: string }>('health.hello', input)
  },
  users: {
    list: () => rpcCall<UserRpc[]>('users.list'),
    get: (input: { userId: string }) => rpcCall<UserRpc>('users.get', input),
    create: (input: { email: string; name?: string }) => rpcCall<UserRpc>('users.create', input),
    update: (input: { userId: string; email?: string; name?: string | null }) =>
      rpcCall<UserRpc>('users.update', input),
    delete: (input: { userId: string }) => rpcCall<UserRpc>('users.delete', input)
  }
}
