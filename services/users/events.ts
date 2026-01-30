import type { DomainEventBase } from '@starter/lib/eventBus'
import type { RequestMeta } from '@starter/lib/serviceMetadata'

export interface UserCreatedEvent extends DomainEventBase {
  type: 'user.created'
  payload: {
    id: string
    email: string
    name: string | null
    createdAt: string
  }
}

export interface UserUpdatedEvent extends DomainEventBase {
  type: 'user.updated'
  payload: {
    id: string
    email: string
    name: string | null
    updatedAt: string
  }
}

export interface UserDeletedEvent extends DomainEventBase {
  type: 'user.deleted'
  payload: {
    id: string
    deletedAt: string
  }
}

export type UserEvent = UserCreatedEvent | UserUpdatedEvent | UserDeletedEvent

export function userCreated(
  user: { userId: string; email: string; name: string | null; createdAt: Date },
  meta?: RequestMeta
): UserCreatedEvent {
  return {
    type: 'user.created',
    payload: {
      id: user.userId,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt.toISOString()
    },
    occurredAt: new Date().toISOString(),
    meta
  }
}

export function userUpdated(
  user: { userId: string; email: string; name: string | null; updatedAt: Date },
  meta?: RequestMeta
): UserUpdatedEvent {
  return {
    type: 'user.updated',
    payload: {
      id: user.userId,
      email: user.email,
      name: user.name,
      updatedAt: user.updatedAt.toISOString()
    },
    occurredAt: new Date().toISOString(),
    meta
  }
}

export function userDeleted(
  user: { userId: string; deletedAt: Date },
  meta?: RequestMeta
): UserDeletedEvent {
  return {
    type: 'user.deleted',
    payload: {
      id: user.userId,
      deletedAt: user.deletedAt.toISOString()
    },
    occurredAt: new Date().toISOString(),
    meta
  }
}
