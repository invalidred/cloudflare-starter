import type { DomainEventBase } from '../eventBus/index.ts'
import type { Logger } from '../logging/index.ts'

export type EventHandler<TEvent extends DomainEventBase, TEnv> = (
  event: TEvent,
  ctx: { env: TEnv; logger: Logger }
) => Promise<void>

export interface MessageBatch<T> {
  readonly messages: readonly Message<T>[]
}

export interface Message<T> {
  readonly id: string
  readonly body: T
  ack(): void
  retry(): void
}

export interface ConsumerContext<TEnv> {
  env: TEnv
  getLogger(): Logger
}

export function createConsumer<TEnv>(context: ConsumerContext<TEnv>) {
  const handlers = new Map<string, EventHandler<DomainEventBase, TEnv>>()

  function on<TEvent extends DomainEventBase>(
    eventType: TEvent['type'],
    handler: EventHandler<TEvent, TEnv>
  ): void {
    handlers.set(eventType, handler as EventHandler<DomainEventBase, TEnv>)
  }

  async function processQueue(batch: MessageBatch<unknown>): Promise<void> {
    const logger = context.getLogger()

    for (const message of batch.messages) {
      const event = message.body as DomainEventBase
      const handler = handlers.get(event.type)

      if (!handler) {
        logger.debug('No handler registered for event type', { eventType: event.type })
        message.ack()
        continue
      }

      try {
        const eventLogger = logger.child({
          eventType: event.type,
          messageId: message.id,
          ...(event.meta || {})
        })

        await handler(event, { env: context.env, logger: eventLogger })
        message.ack()
        eventLogger.debug('Event processed successfully')
      } catch (error) {
        logger.error('Failed to process event', error, {
          eventType: event.type,
          messageId: message.id
        })
        message.retry()
      }
    }
  }

  return { on, processQueue }
}
