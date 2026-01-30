import type { UsersRpc } from '../users/rpc.ts'

// Service binding type that includes RPC methods
type ServiceBinding<T> = T & {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>
}

export interface Env {
  ENV?: string
  VERSION?: string
  USERS_SERVICE: ServiceBinding<UsersRpc>
  // Add more service bindings as needed:
  // ACCOUNT_SERVICE: ServiceBinding<AccountRpc>
}
