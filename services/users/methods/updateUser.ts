import { type AppError, invalidArgument } from '@starter/lib/errors'
import { type AsyncResult, err } from '@starter/lib/result'
import type { RequestMeta } from '@starter/lib/serviceMetadata'
import type { User } from '@starter/pg/schema'
import { z } from 'zod'
import { userUpdated } from '../events.ts'
import type { UsersServiceDeps } from './deps.ts'

export const updateUserInputSchema = z.object({
  userId: z.string().uuid(),
  email: z.string().email().optional(),
  name: z.string().min(1).optional().nullable()
})

export interface UpdateUserInput extends z.infer<typeof updateUserInputSchema> {
  meta?: RequestMeta
}

export async function updateUser(
  deps: UsersServiceDeps,
  input: UpdateUserInput
): AsyncResult<User, AppError> {
  const { repo, eventBus, logger } = deps

  // 1. Validate input
  const parsed = updateUserInputSchema.safeParse(input)
  if (!parsed.success) {
    return err(invalidArgument(parsed.error.message))
  }

  const { userId, ...updateData } = parsed.data

  // 2. Update user
  const updated = await repo.update(userId, updateData)

  if (!updated.ok) {
    return updated
  }

  // 3. Publish event (fire-and-forget)
  eventBus.publish(userUpdated(updated.value, input.meta)).catch((error) => {
    logger.error('Failed to publish user.updated event', error)
  })

  logger.info('User updated', { userId })

  return updated
}
