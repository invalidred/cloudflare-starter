import { type AppError, alreadyExists, invalidArgument } from '@starter/lib/errors'
import { type AsyncResult, err, ok } from '@starter/lib/result'
import type { RequestMeta } from '@starter/lib/serviceMetadata'
import type { User } from '@starter/pg/schema'
import { z } from 'zod'
import { userCreated } from '../events.ts'
import type { UsersServiceDeps } from './deps.ts'

export const createUserInputSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).optional()
})

export interface CreateUserInput extends z.infer<typeof createUserInputSchema> {
  meta?: RequestMeta
}

export async function createUser(
  deps: UsersServiceDeps,
  input: CreateUserInput
): AsyncResult<User, AppError> {
  const { repo, eventBus, logger } = deps

  // 1. Validate input
  const parsed = createUserInputSchema.safeParse(input)
  if (!parsed.success) {
    return err(invalidArgument(parsed.error.message))
  }

  // 2. Check for existing user with same email
  const existing = await repo.findByEmail(parsed.data.email)
  if (existing.ok) {
    return err(alreadyExists('User with this email already exists'))
  }

  // 3. Create user
  const created = await repo.create({
    email: parsed.data.email,
    name: parsed.data.name ?? null
  })

  if (!created.ok) {
    return created
  }

  // 4. Publish event (fire-and-forget)
  eventBus.publish(userCreated(created.value, input.meta)).catch((error) => {
    logger.error('Failed to publish user.created event', error)
  })

  logger.info('User created', { userId: created.value.userId, email: created.value.email })

  return created
}
