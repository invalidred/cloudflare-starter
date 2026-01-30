import { type AppError, internalError, notFound } from '@starter/lib/errors'
import type { Logger } from '@starter/lib/logging'
import { type AsyncResult, err, ok } from '@starter/lib/result'
import { type NewUser, type User, users } from '@starter/pg/schema'
import { and, eq, isNull } from 'drizzle-orm'
import type { Database } from '../db/client.ts'

export interface UsersRepo {
  findById(userId: string): AsyncResult<User, AppError>
  findByEmail(email: string): AsyncResult<User, AppError>
  list(): AsyncResult<User[], AppError>
  create(data: NewUser): AsyncResult<User, AppError>
  update(userId: string, data: Partial<NewUser>): AsyncResult<User, AppError>
  softDelete(userId: string): AsyncResult<User, AppError>
}

export function createUsersRepo(db: Database, logger: Logger): UsersRepo {
  return {
    async findById(userId: string): AsyncResult<User, AppError> {
      try {
        const result = await db
          .select()
          .from(users)
          .where(and(eq(users.userId, userId), isNull(users.deletedAt)))
          .limit(1)

        if (result.length === 0) {
          return err(notFound(`User not found: ${userId}`))
        }

        return ok(result[0])
      } catch (error) {
        logger.error('Failed to find user by ID', error, { userId })
        return err(internalError('Failed to find user'))
      }
    },

    async findByEmail(email: string): AsyncResult<User, AppError> {
      try {
        const result = await db
          .select()
          .from(users)
          .where(and(eq(users.email, email), isNull(users.deletedAt)))
          .limit(1)

        if (result.length === 0) {
          return err(notFound(`User not found with email: ${email}`))
        }

        return ok(result[0])
      } catch (error) {
        logger.error('Failed to find user by email', error, { email })
        return err(internalError('Failed to find user'))
      }
    },

    async list(): AsyncResult<User[], AppError> {
      try {
        const result = await db.select().from(users).where(isNull(users.deletedAt))
        return ok(result)
      } catch (error) {
        logger.error('Failed to list users', error)
        return err(internalError('Failed to list users'))
      }
    },

    async create(data: NewUser): AsyncResult<User, AppError> {
      try {
        const result = await db.insert(users).values(data).returning()
        return ok(result[0])
      } catch (error) {
        logger.error('Failed to create user', error, { email: data.email })
        return err(internalError('Failed to create user'))
      }
    },

    async update(userId: string, data: Partial<NewUser>): AsyncResult<User, AppError> {
      try {
        const result = await db
          .update(users)
          .set({ ...data, updatedAt: new Date() })
          .where(and(eq(users.userId, userId), isNull(users.deletedAt)))
          .returning()

        if (result.length === 0) {
          return err(notFound(`User not found: ${userId}`))
        }

        return ok(result[0])
      } catch (error) {
        logger.error('Failed to update user', error, { userId })
        return err(internalError('Failed to update user'))
      }
    },

    async softDelete(userId: string): AsyncResult<User, AppError> {
      try {
        const result = await db
          .update(users)
          .set({ deletedAt: new Date(), updatedAt: new Date() })
          .where(and(eq(users.userId, userId), isNull(users.deletedAt)))
          .returning()

        if (result.length === 0) {
          return err(notFound(`User not found: ${userId}`))
        }

        return ok(result[0])
      } catch (error) {
        logger.error('Failed to delete user', error, { userId })
        return err(internalError('Failed to delete user'))
      }
    }
  }
}
