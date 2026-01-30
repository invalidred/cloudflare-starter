import type { Hyperdrive, Queue } from '@cloudflare/workers-types'

export interface Env {
  ENV?: string
  VERSION?: string
  HYPERDRIVE: Hyperdrive
  DOMAIN_EVENTS_QUEUE: Queue
}
