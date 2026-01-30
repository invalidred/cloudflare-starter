# Cloudflare Starter

A production-ready starter template for building event-driven microservices on Cloudflare Workers with PostgreSQL.

## Features

- **oRPC** - Type-safe RPC with end-to-end TypeScript support
- **Cloudflare Workers** - Edge-first serverless compute
- **Service Bindings** - Zero-latency internal service communication
- **Drizzle ORM** - Type-safe database access with PostgreSQL (via Hyperdrive)
- **Event-Driven Architecture** - Queue-based event system with fan-out pattern
- **TanStack Router** - File-based routing with type-safe navigation
- **TanStack Query** - Powerful data fetching with caching
- **Tailwind CSS** - Utility-first styling

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Web App (React)                          │
│              TanStack Router + TanStack Query               │
└─────────────────────────┬───────────────────────────────────┘
                          │ oRPC Client (RPCLink)
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                        Gateway                               │
│              (oRPC HTTP API + RPCHandler)                   │
└─────────────────────────┬───────────────────────────────────┘
                          │ Service Bindings (RPC)
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                    Services Layer                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │   Users     │  │   Account   │  │    Auth     │  ...    │
│  │   Service   │  │   Service   │  │   Service   │         │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘         │
│         └────────────────┼────────────────┘                 │
│                          ▼                                   │
│              ┌─────────────────────┐                        │
│              │  Domain Events Queue │                        │
│              └──────────┬──────────┘                        │
│                         ▼                                    │
│              ┌─────────────────────┐                        │
│              │  Events Topic Worker │  (Fan-out)            │
│              └──────────┬──────────┘                        │
│                         │                                    │
│         ┌───────────────┼───────────────┐                   │
│         ▼               ▼               ▼                   │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐            │
│  │   Users    │  │  Account   │  │    Auth    │            │
│  │  Consumer  │  │  Consumer  │  │  Consumer  │            │
│  └────────────┘  └────────────┘  └────────────┘            │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
              ┌─────────────────────┐
              │      PostgreSQL      │
              │   (via Hyperdrive)   │
              └─────────────────────┘
```

## Quick Start

```bash
# 1. Install dependencies
pnpm install

# 2. Start PostgreSQL (requires Docker)
pnpm db:start

# 3. Run database migrations
pnpm db:migrate

# 4. Start all services + web app
pnpm start
```

The app will be available at:
- **Web App**: http://localhost:3000
- **Gateway API**: http://localhost:8790/rpc
- **Drizzle Studio**: http://localhost:4983

## Project Structure

```
cloudflare-starter/
├── apps/
│   └── web/                    # React frontend (TanStack Router + Query)
├── libs/
│   └── lib/                    # Shared utilities (errors, result, logging)
├── packages/
│   └── orpc-contracts/         # Shared API schemas (Zod + oRPC contracts)
├── services/
│   ├── gateway/                # Public HTTP API (oRPC)
│   ├── users/                  # Example domain service
│   │   └── consumer/           # Queue consumer for user events
│   ├── events/
│   │   └── topic/              # Event fan-out worker
│   └── pg/                     # Drizzle schema & migrations
├── scripts/
│   └── dev-services.mjs        # Multi-worker orchestration
└── docker-compose.yml          # Local PostgreSQL
```

## Development Commands

```bash
# Start everything (DB + services + web + studio)
pnpm start

# Just services (backend)
pnpm start:services

# Just web app (frontend)
pnpm start:web

# Database operations
pnpm db:start          # Start PostgreSQL container
pnpm db:generate       # Generate migrations from schema changes
pnpm db:migrate        # Apply migrations
pnpm db:studio         # Open Drizzle Studio

# Code quality
pnpm fmt               # Format code
pnpm typecheck         # TypeScript check
```

## Key Patterns

### oRPC Gateway Layer

The gateway is the public HTTP API entry point. It uses [oRPC](https://orpc.unnoq.com/) with `RPCHandler` to handle incoming requests and routes them to internal services via Cloudflare Service Bindings.

**How it works:**

1. **Frontend Client** - Uses `createORPCClient` with `RPCLink` to make typed RPC calls:
   ```typescript
   // apps/web/src/lib/rpc.ts
   import { createORPCClient } from '@orpc/client'
   import { RPCLink } from '@orpc/client/fetch'
   import type { RouterClient } from '@orpc/server'
   import type { router } from '@starter/gateway/routers/index.ts'

   const link = new RPCLink({
     url: 'http://localhost:8790/rpc',
     fetch: (request, init) => fetch(request, { ...init, credentials: 'include' })
   })

   export const client: RouterClient<typeof router> = createORPCClient(link)
   ```

2. **Gateway Router** - Defines procedures that call internal services:
   ```typescript
   // services/gateway/routers/users.ts
   export const usersRouter = {
     list: publicProcedure.output(schemas.users.list.output).handler(async ({ context }) => {
       const data = await unwrapServiceResponse<UserRpc[]>(
         context.env.USERS_SERVICE.listUsers({ meta })  // Service Binding call
       )
       return data
     }),
     // ...
   }
   ```

3. **Service Bindings** - Zero-latency RPC between Workers (no HTTP overhead):
   ```typescript
   // Gateway calls service directly via binding
   context.env.USERS_SERVICE.createUser({ email, name, meta })
   ```

**Key files:**
- `services/gateway/index.ts` - HTTP entry point with `RPCHandler`
- `services/gateway/orpc.ts` - Procedure definitions (`publicProcedure`, `protectedProcedure`)
- `services/gateway/routers/*.ts` - Route handlers that call services
- `packages/orpc-contracts/index.ts` - Shared Zod schemas for validation

### Service Layer

Services extend `WorkerEntrypoint` and implement typed RPC interfaces. They handle business logic and return `Result<T, E>` types.

```typescript
// services/users/index.ts
export default class UsersService extends WorkerEntrypoint<Env> implements UsersRpc {
  async createUser(input: { email: string; name?: string; meta?: RequestMeta }) {
    const deps = this.createDeps(input.meta)
    const result = await createUser(deps, input)
    return result.ok ? ok(createServiceResponse(toUserRpc(result.value))) : err(result.error)
  }
  // ...
}
```

### Result Type

All service methods return `Result<T, E>` for explicit error handling (no thrown exceptions):

```typescript
import { ok, err, type AsyncResult } from '@starter/lib/result'
import { notFound, invalidArgument } from '@starter/lib/errors'

async function createUser(deps: Deps, input: CreateInput): AsyncResult<User, AppError> {
  if (!isValidEmail(input.email)) {
    return err(invalidArgument('Invalid email format'))
  }

  const user = await deps.repo.create(input)
  return ok(user)
}
```

**Error types:** `NOT_FOUND`, `ALREADY_EXISTS`, `INVALID_ARGUMENT`, `INTERNAL`, `UNAUTHORIZED`

### oRPC Client (Frontend)

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { client } from '@/lib/rpc'

function UsersPage() {
  const queryClient = useQueryClient()

  // Query - automatically cached and refetched
  const usersQuery = useQuery({
    queryKey: ['users', 'list'],
    queryFn: () => client.users.list()
  })

  // Mutation - invalidates cache on success
  const createUser = useMutation({
    mutationFn: (data: { email: string; name?: string }) => client.users.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] })
  })
}
```

### Event-Driven Architecture

Services publish domain events to a central queue, which are then fanned out to service-specific consumers.

**1. Publishing Events (fire-and-forget):**
```typescript
// Inside a service method
eventBus.publish({
  type: 'user.created',
  payload: { id: user.id, email: user.email },
  occurredAt: new Date().toISOString(),
  meta: input.meta
})
```

**2. Fan-out (events-topic worker):**
```typescript
// services/events/topic/index.ts
const queues = [env.USERS_EVENTS_QUEUE, env.ACCOUNT_EVENTS_QUEUE]
const eventBus = createMultiQueueEventBus(queues, logger)
await eventBus.publish(event)  // Sends to all downstream queues
```

**3. Consuming Events:**
```typescript
// services/users/consumer/index.ts
const consumer = createConsumer({ env, getLogger: () => logger })

consumer.on('user.created', async (event, ctx) => {
  ctx.logger.info('Handling user.created', { userId: event.payload.id })
  // Send welcome email, sync to external system, etc.
})

consumer.on('user.deleted', async (event, ctx) => {
  // Clean up related resources
})
```

### Request Tracing

Every request gets a `requestId` and `traceId` that propagate through the system:

```typescript
// Gateway creates context
const requestId = request.headers.get('x-request-id') || generateRequestId()
const traceId = request.headers.get('x-trace-id') || generateTraceId()

// Passed to services via meta
context.env.USERS_SERVICE.createUser({ email, name, meta: { requestId, traceId, source: 'gateway' } })

// Available in logs
logger.child({ requestId, traceId }).info('Processing request')
```

## Adding a New Service

1. **Create service directory** in `services/{name}/`:
   ```
   services/accounts/
   ├── index.ts          # WorkerEntrypoint class
   ├── env.ts            # Environment bindings
   ├── rpc.ts            # RPC interface types
   ├── schema.ts         # Domain types & mappers
   ├── wrangler.toml     # Worker config
   ├── db/
   │   └── client.ts     # Database connection
   ├── repo/
   │   └── index.ts      # Database operations
   ├── methods/
   │   └── index.ts      # Business logic
   └── events/
       └── index.ts      # Domain event factories
   ```

2. **Add service binding** to gateway's `wrangler.toml`:
   ```toml
   [[services]]
   binding = "ACCOUNTS_SERVICE"
   service = "accounts-service-dev"
   ```

3. **Create router** in `services/gateway/routers/accounts.ts`

4. **Add contracts** to `packages/orpc-contracts/index.ts`

5. **Create consumer** (if handling events) in `services/accounts/consumer/`

## Deployment

1. **Create Cloudflare resources:**
   - Hyperdrive connection to your PostgreSQL
   - Queues: `domain-events`, `users-events`, etc.
   - Pages project for web app

2. **Update `wrangler.toml` files** with your resource IDs:
   ```toml
   # Example: services/users/wrangler.toml
   [[hyperdrive]]
   binding = "HYPERDRIVE"
   id = "your-hyperdrive-id"

   [[queues.producers]]
   binding = "DOMAIN_EVENTS_QUEUE"
   queue = "domain-events-prod"
   ```

3. **Deploy:**
   ```bash
   pnpm deploy:services:dev    # Deploy all services
   pnpm deploy:consumers:dev   # Deploy all consumers
   pnpm deploy:web:dev         # Deploy web app
   ```

## Environment Variables

| Variable | Description | Where |
|----------|-------------|-------|
| `DATABASE_URL` | PostgreSQL connection string | `.dev.vars` (local) |
| `LOG_LEVEL` | Logging level (`debug`, `info`, `warn`, `error`) | `.dev.vars` / Cloudflare |
| `VITE_ORPC_URL` | Gateway URL for frontend | `apps/web/.env` |

## Documentation

See [CLAUDE.md](./CLAUDE.md) for detailed documentation on:
- Complete service structure and patterns
- Step-by-step guide for adding new services
- Adding new frontend routes
- Naming conventions
- Database migrations
- Testing patterns

## License

MIT
