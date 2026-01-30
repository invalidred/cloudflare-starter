import { type MessageBatch, createConsumer } from '@starter/lib/consumer'
import { createServiceLogger } from '@starter/lib/logging'
import type { Env } from './env.ts'

function setupHandlers(env: Env) {
  const consumer = createConsumer({
    env,
    getLogger: () => createServiceLogger(env, 'users-consumer')
  })

  // Register event handlers
  consumer.on('user.created', async (event, ctx) => {
    ctx.logger.info('Handling user.created event', {
      userId: event.payload.id,
      email: event.payload.email
    })

    // Example: Send welcome email, sync to external system, etc.
    // await sendWelcomeEmail(event.payload.email)
  })

  consumer.on('user.updated', async (event, ctx) => {
    ctx.logger.info('Handling user.updated event', {
      userId: event.payload.id
    })

    // Example: Update search index, sync to external system, etc.
  })

  consumer.on('user.deleted', async (event, ctx) => {
    ctx.logger.info('Handling user.deleted event', {
      userId: event.payload.id
    })

    // Example: Clean up related resources, notify external systems, etc.
  })

  return consumer
}

export default {
  async queue(batch: MessageBatch<unknown>, env: Env): Promise<void> {
    const consumer = setupHandlers(env)
    await consumer.processQueue(batch)
  },

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)

    if (url.pathname === '/health') {
      return new Response('ok', { status: 200 })
    }

    return new Response('Not Found', { status: 404 })
  }
}
