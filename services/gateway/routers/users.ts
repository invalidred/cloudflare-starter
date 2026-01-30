import { type UserRpc, schemas } from '@starter/orpc-contracts'
import { publicProcedure } from '../orpc.ts'
import { unwrapServiceResponse } from '../utils.ts'

export const usersRouter = {
  list: publicProcedure.output(schemas.users.list.output).handler(async ({ context }) => {
    const meta = {
      requestId: context.requestId,
      traceId: context.traceId,
      source: 'gateway'
    }
    const data = await unwrapServiceResponse<UserRpc[]>(
      context.env.USERS_SERVICE.listUsers({ meta })
    )
    context.logger.info('Users list retrieved', { count: data.length })
    return data
  }),

  get: publicProcedure
    .input(schemas.users.get.input)
    .output(schemas.users.get.output)
    .handler(async ({ input, context }) => {
      const meta = {
        requestId: context.requestId,
        traceId: context.traceId,
        source: 'gateway'
      }
      return unwrapServiceResponse<UserRpc>(
        context.env.USERS_SERVICE.getUser({ userId: input.userId, meta })
      )
    }),

  create: publicProcedure
    .input(schemas.users.create.input)
    .output(schemas.users.create.output)
    .handler(async ({ input, context }) => {
      const meta = {
        requestId: context.requestId,
        traceId: context.traceId,
        source: 'gateway'
      }
      const data = await unwrapServiceResponse<UserRpc>(
        context.env.USERS_SERVICE.createUser({ ...input, meta })
      )
      context.logger.info('User created', { userId: data.id })
      return data
    }),

  update: publicProcedure
    .input(schemas.users.update.input)
    .output(schemas.users.update.output)
    .handler(async ({ input, context }) => {
      const meta = {
        requestId: context.requestId,
        traceId: context.traceId,
        source: 'gateway'
      }
      const data = await unwrapServiceResponse<UserRpc>(
        context.env.USERS_SERVICE.updateUser({ ...input, meta })
      )
      context.logger.info('User updated', { userId: data.id })
      return data
    }),

  delete: publicProcedure
    .input(schemas.users.delete.input)
    .output(schemas.users.delete.output)
    .handler(async ({ input, context }) => {
      const meta = {
        requestId: context.requestId,
        traceId: context.traceId,
        source: 'gateway'
      }
      const data = await unwrapServiceResponse<UserRpc>(
        context.env.USERS_SERVICE.deleteUser({ userId: input.userId, meta })
      )
      context.logger.info('User deleted', { userId: data.id })
      return data
    })
}
