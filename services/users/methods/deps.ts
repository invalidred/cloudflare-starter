import type { EventBus } from '@starter/lib/eventBus'
import type { Logger } from '@starter/lib/logging'
import type { UsersRepo } from '../repo/index.ts'

export interface UsersServiceDeps {
  repo: UsersRepo
  eventBus: EventBus
  logger: Logger
}
