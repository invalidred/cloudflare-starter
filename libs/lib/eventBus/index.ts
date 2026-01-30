import type { Logger } from '../logging/index.ts'
import type { RequestMeta } from '../serviceMetadata/index.ts'

export interface DomainEventBase {
  type: string
  payload: Record<string, unknown>
  occurredAt: string
  meta?: RequestMeta
}

export interface EventBus {
  publish(event: DomainEventBase): Promise<void>
}

export interface EventBusFactory<TDb = unknown> {
  create(db: TDb, logger: Logger): EventBus
}

export interface QueueBinding {
  send(message: unknown): Promise<void>
}

export function createQueueEventBusFactory<TDb>(
  queue: QueueBinding,
  ctx: ExecutionContext
): EventBusFactory<TDb> {
  return {
    create(_db: TDb, logger: Logger): EventBus {
      return {
        async publish(event: DomainEventBase): Promise<void> {
          ctx.waitUntil(
            queue
              .send(event)
              .then(() => logger.debug('Event published to queue', { eventType: event.type }))
              .catch((err) =>
                logger.error('Failed to publish event to queue', err, { eventType: event.type })
              )
          )
        }
      }
    }
  }
}

export function createMultiQueueEventBus(queues: QueueBinding[], logger: Logger): EventBus {
  return {
    async publish(event: DomainEventBase): Promise<void> {
      const results = await Promise.allSettled(queues.map((q) => q.send(event)))

      const failed = results.filter((r) => r.status === 'rejected')
      if (failed.length > 0) {
        logger.warn('Some queues failed to receive event', {
          eventType: event.type,
          failedCount: failed.length,
          totalQueues: queues.length
        })
      }
    }
  }
}

export function createNoOpEventBus(): EventBus {
  return {
    async publish(_event: DomainEventBase): Promise<void> {
      // No-op for testing or when events are disabled
    }
  }
}
