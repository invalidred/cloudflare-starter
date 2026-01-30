import type { Queue } from '@cloudflare/workers-types'

export interface Env {
  ENV?: string
  VERSION?: string
  USERS_EVENTS_QUEUE: Queue
  // Add more queues as you add services:
  // ACCOUNT_EVENTS_QUEUE: Queue
}
