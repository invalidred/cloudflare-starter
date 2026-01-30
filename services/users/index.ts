import { WorkerEntrypoint } from 'cloudflare:workers'
import { type EventBusFactory, createQueueEventBusFactory } from '@starter/lib/eventBus'
import { type Logger, createServiceLogger } from '@starter/lib/logging'
import { err, ok } from '@starter/lib/result'
import { type RequestMeta, createServiceResponse } from '@starter/lib/serviceMetadata'
import { type Database, createDbClient } from './db/client.ts'
import type { Env } from './env.ts'
import {
  type UsersServiceDeps,
  createUser,
  deleteUser,
  getUser,
  listUsers,
  updateUser
} from './methods/index.ts'
import { createUsersRepo } from './repo/index.ts'
import type { UsersRpc } from './rpc.ts'
import { toUserRpc } from './schema.ts'

export default class UsersService extends WorkerEntrypoint<Env> implements UsersRpc {
  private logger: Logger
  private eventBusFactory: EventBusFactory<Database>

  constructor(ctx: ExecutionContext, env: Env) {
    super(ctx, env)
    this.logger = createServiceLogger(env, 'users-service')
    this.eventBusFactory = createQueueEventBusFactory(env.DOMAIN_EVENTS_QUEUE, ctx)
  }

  private createDeps(meta?: RequestMeta): UsersServiceDeps {
    const requestLogger = meta ? this.logger.child(meta) : this.logger
    const db = createDbClient(this.env)
    return {
      repo: createUsersRepo(db, requestLogger),
      eventBus: this.eventBusFactory.create(db, requestLogger),
      logger: requestLogger
    }
  }

  async createUser(input: { email: string; name?: string; meta?: RequestMeta }) {
    const deps = this.createDeps(input.meta)
    const result = await createUser(deps, input)
    return result.ok ? ok(createServiceResponse(toUserRpc(result.value))) : err(result.error)
  }

  async updateUser(input: {
    userId: string
    email?: string
    name?: string | null
    meta?: RequestMeta
  }) {
    const deps = this.createDeps(input.meta)
    const result = await updateUser(deps, input)
    return result.ok ? ok(createServiceResponse(toUserRpc(result.value))) : err(result.error)
  }

  async deleteUser(input: { userId: string; meta?: RequestMeta }) {
    const deps = this.createDeps(input.meta)
    const result = await deleteUser(deps, input)
    return result.ok ? ok(createServiceResponse(toUserRpc(result.value))) : err(result.error)
  }

  async getUser(input: { userId: string; meta?: RequestMeta }) {
    const deps = this.createDeps(input.meta)
    const result = await getUser(deps, input)
    return result.ok ? ok(createServiceResponse(toUserRpc(result.value))) : err(result.error)
  }

  async listUsers(input: { meta?: RequestMeta }) {
    const deps = this.createDeps(input.meta)
    const result = await listUsers(deps, input)
    return result.ok ? ok(createServiceResponse(result.value.map(toUserRpc))) : err(result.error)
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)

    if (url.pathname === '/health') {
      return new Response('ok', { status: 200 })
    }

    return new Response('Not Found', { status: 404 })
  }
}
