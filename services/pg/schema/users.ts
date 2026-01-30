import { pgSchema, text, timestamp, uuid } from 'drizzle-orm/pg-core'

export const usersSchema = pgSchema('users')

export const users = usersSchema.table('users', {
  userId: uuid('user_id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  name: text('name'),
  createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'date' }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { mode: 'date' })
})

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert
