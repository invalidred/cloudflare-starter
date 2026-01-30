import { type AppError, invalidArgument } from '@starter/lib/errors'
import { type AsyncResult, err } from '@starter/lib/result'
import type { RequestMeta } from '@starter/lib/serviceMetadata'
import type { User } from '@starter/pg/schema'
import { z } from 'zod'
import type { UsersServiceDeps } from './deps.ts'

export const getUserInputSchema = z.object({
  userId: z.string().uuid()
})

export interface GetUserInput extends z.infer<typeof getUserInputSchema> {
  meta?: RequestMeta
}

export async function getUser(
  deps: UsersServiceDeps,
  input: GetUserInput
): AsyncResult<User, AppError> {
  const { repo } = deps

  // 1. Validate input
  const parsed = getUserInputSchema.safeParse(input)
  if (!parsed.success) {
    return err(invalidArgument(parsed.error.message))
  }

  // 2. Get user
  return repo.findById(parsed.data.userId)
}
