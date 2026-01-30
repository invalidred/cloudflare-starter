import type { AppError } from '@starter/lib/errors'
import type { AsyncResult } from '@starter/lib/result'
import type { RequestMeta } from '@starter/lib/serviceMetadata'
import type { User } from '@starter/pg/schema'
import type { UsersServiceDeps } from './deps.ts'

export interface ListUsersInput {
  meta?: RequestMeta
}

export async function listUsers(
  deps: UsersServiceDeps,
  _input: ListUsersInput
): AsyncResult<User[], AppError> {
  const { repo } = deps
  return repo.list()
}
