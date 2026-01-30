import type { UserEvent } from '../users/events.ts'

// Add other event types here as you create more services
// import type { AccountEvent } from '../account/events.ts'

export type DomainEvent = UserEvent // | AccountEvent | ...

export type DomainEventType = DomainEvent['type']

export type EventForType<T extends DomainEventType> = Extract<DomainEvent, { type: T }>
