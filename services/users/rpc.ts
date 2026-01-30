import type { AppError } from '@starter/lib/errors'
import type { Result } from '@starter/lib/result'
import type { RequestMeta, ServiceResponse } from '@starter/lib/serviceMetadata'
import type { UserRpc } from './schema.ts'

export interface UsersRpc {
  createUser(input: {
    email: string
    name?: string
    meta?: RequestMeta
  }): Promise<Result<ServiceResponse<UserRpc>, AppError>>

  updateUser(input: {
    userId: string
    email?: string
    name?: string | null
    meta?: RequestMeta
  }): Promise<Result<ServiceResponse<UserRpc>, AppError>>

  deleteUser(input: {
    userId: string
    meta?: RequestMeta
  }): Promise<Result<ServiceResponse<UserRpc>, AppError>>

  getUser(input: {
    userId: string
    meta?: RequestMeta
  }): Promise<Result<ServiceResponse<UserRpc>, AppError>>

  listUsers(input: {
    meta?: RequestMeta
  }): Promise<Result<ServiceResponse<UserRpc[]>, AppError>>
}
