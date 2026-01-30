import { jsonb, pgSchema, text, timestamp, uuid } from 'drizzle-orm/pg-core'

export const eventsSchema = pgSchema('events')

export const domainEvents = eventsSchema.table('domain_events', {
  eventId: uuid('event_id').primaryKey().defaultRandom(),
  type: text('type').notNull(),
  payload: jsonb('payload').notNull(),
  occurredAt: timestamp('occurred_at', { mode: 'date' }).notNull(),
  createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow()
})

export type DomainEventRecord = typeof domainEvents.$inferSelect
export type NewDomainEventRecord = typeof domainEvents.$inferInsert
