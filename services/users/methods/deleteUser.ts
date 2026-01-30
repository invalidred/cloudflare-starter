import { type AppError, invalidArgument } from '@starter/lib/errors'
import { type AsyncResult, err } from '@starter/lib/result'
import type { RequestMeta } from '@starter/lib/serviceMetadata'
import type { User } from '@starter/pg/schema'
import { z } from 'zod'
import { userDeleted } from '../events.ts'
import type { UsersServiceDeps } from './deps.ts'

export const deleteUserInputSchema = z.object({
  userId: z.string().uuid()
})

export interface DeleteUserInput extends z.infer<typeof deleteUserInputSchema> {
  meta?: RequestMeta
}

export async function deleteUser(
  deps: UsersServiceDeps,
  input: DeleteUserInput
): AsyncResult<User, AppError> {
  const { repo, eventBus, logger } = deps

  // 1. Validate input
  const parsed = deleteUserInputSchema.safeParse(input)
  if (!parsed.success) {
    return err(invalidArgument(parsed.error.message))
  }

  // 2. Soft delete user
  const deleted = await repo.softDelete(parsed.data.userId)

  if (!deleted.ok) {
    return deleted
  }

  // 3. Publish event (fire-and-forget)
  eventBus
    .publish(
      userDeleted(
        {
          userId: deleted.value.userId,
          deletedAt: deleted.value.deletedAt!
        },
        input.meta
      )
    )
    .catch((error) => {
      logger.error('Failed to publish user.deleted event', error)
    })

  logger.info('User deleted', { userId: parsed.data.userId })

  return deleted
}
