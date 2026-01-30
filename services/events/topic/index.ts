import { createMultiQueueEventBus } from '@starter/lib/eventBus'
import type { DomainEventBase } from '@starter/lib/eventBus'
import { createServiceLogger } from '@starter/lib/logging'
import type { Env } from './env.ts'

interface MessageBatch<T> {
  messages: Message<T>[]
}

interface Message<T> {
  id: string
  body: T
  ack(): void
  retry(): void
}

export default {
  async queue(batch: MessageBatch<DomainEventBase>, env: Env): Promise<void> {
    const logger = createServiceLogger(env, 'events-topic')

    // Collect all downstream queues for fan-out
    const queues = [
      env.USERS_EVENTS_QUEUE
      // Add more queues as you add services:
      // env.ACCOUNT_EVENTS_QUEUE,
    ]

    const eventBus = createMultiQueueEventBus(queues, logger)

    for (const message of batch.messages) {
      const event = message.body

      try {
        logger.debug('Fanning out event', {
          eventType: event.type,
          messageId: message.id,
          queueCount: queues.length
        })

        await eventBus.publish(event)
        message.ack()

        logger.debug('Event fanned out successfully', { eventType: event.type })
      } catch (error) {
        logger.error('Failed to fan out event', error, {
          eventType: event.type,
          messageId: message.id
        })
        message.retry()
      }
    }
  },

  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    if (url.pathname === '/health') {
      return new Response('ok', { status: 200 })
    }

    return new Response('Not Found', { status: 404 })
  }
}
