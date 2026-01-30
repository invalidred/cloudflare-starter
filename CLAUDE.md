# Cloudflare Starter

A production-ready starter template for building event-driven microservices on Cloudflare Workers with PostgreSQL.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           Web App (React)                                │
│                     TanStack Router + TanStack Query                     │
│                        http://localhost:3000                             │
└──────────────────────────────┬──────────────────────────────────────────┘
                               │ oRPC Client
                               ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                              Gateway                                      │
│                         (oRPC HTTP API)                                  │
│                      http://localhost:8790/rpc                           │
└──────────────────────────────┬──────────────────────────────────────────┘
                               │ Service Bindings
                               ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                           Services Layer                                  │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐         │
│  │  Users Service  │  │ Account Service │  │  Auth Service   │  ...    │
│  │   (RPC-based)   │  │   (RPC-based)   │  │   (RPC-based)   │         │
│  └────────┬────────┘  └────────┬────────┘  └────────┬────────┘         │
│           │                    │                    │                   │
│           └────────────────────┼────────────────────┘                   │
│                                │                                         │
│                                ▼                                         │
│                    ┌───────────────────────┐                            │
│                    │   Domain Events Queue │                            │
│                    └───────────┬───────────┘                            │
│                                │                                         │
│                                ▼                                         │
│                    ┌───────────────────────┐                            │
│                    │   Events Topic Worker │  (Fan-out)                 │
│                    └───────────┬───────────┘                            │
│                                │                                         │
│              ┌─────────────────┼─────────────────┐                      │
│              ▼                 ▼                 ▼                      │
│     ┌─────────────┐   ┌─────────────┐   ┌─────────────┐                │
│     │Users Events │   │Account Evts │   │ Auth Events │                │
│     │   Queue     │   │   Queue     │   │   Queue     │                │
│     └──────┬──────┘   └──────┬──────┘   └──────┬──────┘                │
│            ▼                 ▼                 ▼                        │
│     ┌─────────────┐   ┌─────────────┐   ┌─────────────┐                │
│     │   Users     │   │  Account    │   │    Auth     │                │
│     │  Consumer   │   │  Consumer   │   │  Consumer   │                │
│     └─────────────┘   └─────────────┘   └─────────────┘                │
└─────────────────────────────────────────────────────────────────────────┘
                               │
                               ▼
                    ┌───────────────────────┐
                    │  PostgreSQL (Hyperdrive)│
                    │    + Drizzle ORM        │
                    └───────────────────────┘
```

## Project Structure

```
cloudflare-starter/
├── apps/
│   └── web/                    # React frontend
│       ├── src/
│       │   ├── routes/         # File-based routing (TanStack Router)
│       │   ├── lib/            # RPC client, query client
│       │   └── main.tsx        # App entry point
│       ├── vite.config.ts      # Vite configuration
│       └── tailwind.config.js  # Tailwind CSS config
├── libs/
│   └── lib/                    # Shared utilities
│       ├── errors/             # Standardized error types
│       ├── result/             # Result<T,E> railway-oriented programming
│       ├── logging/            # Structured JSON logging
│       ├── consumer/           # Queue consumer utilities
│       ├── eventBus/           # Event publishing utilities
│       ├── db/                 # Database connection helpers
│       └── serviceMetadata/    # Request context & tracing
├── packages/
│   └── orpc-contracts/         # Shared API schemas (Zod)
├── services/
│   ├── gateway/                # Public HTTP API (oRPC)
│   ├── users/                  # Example domain service
│   │   ├── consumer/           # Queue consumer for users-events
│   │   ├── db/                 # Database client
│   │   ├── methods/            # Business logic methods
│   │   ├── repo/               # Data access layer
│   │   └── index.ts            # WorkerEntrypoint
│   ├── events/
│   │   └── topic/              # Event fan-out worker
│   └── pg/                     # Drizzle schema & migrations
├── scripts/
│   ├── dev-services.mjs        # Multi-worker orchestration
│   └── init-db.sql             # Initial DB schema creation
├── docker-compose.yml          # Local PostgreSQL
├── biome.json                  # Linter/formatter config
└── pnpm-workspace.yaml         # Monorepo workspace config
```

## Frontend (Web App)

### Stack
- **React 18** with TypeScript
- **TanStack Router** - File-based routing with type-safe navigation
- **TanStack Query** - Data fetching with caching
- **oRPC Client** - Type-safe RPC calls to the gateway
- **Tailwind CSS** - Utility-first styling
- **Vite** - Fast build tool
- **Cloudflare Pages** - Deployment target

### File-Based Routing
Routes are defined in `apps/web/src/routes/`:
```
routes/
├── __root.tsx          # Root layout with navigation
├── index.tsx           # Home page (/)
└── users/
    ├── index.tsx       # Users list (/users)
    ├── new.tsx         # Create user form (/users/new)
    └── $userId.tsx     # User detail (/users/:userId)
```

### Using the oRPC Client
```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { client } from '@/lib/rpc'

// In a component
function UsersPage() {
  const queryClient = useQueryClient()

  // Query
  const usersQuery = useQuery({
    queryKey: ['users', 'list'],
    queryFn: () => client.users.list()
  })

  // Mutation
  const createUser = useMutation({
    mutationFn: (data: { email: string; name?: string }) => client.users.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
    }
  })

  // Use the mutation
  createUser.mutate({ email: 'user@example.com', name: 'John' })
}
```

## Key Patterns

### 1. Service Structure
Each service follows this structure:
- `index.ts` - WorkerEntrypoint class implementing RPC interface
- `env.ts` - Type-safe environment bindings
- `rpc.ts` - RPC interface definition
- `schema.ts` - Zod schemas for DTOs
- `events.ts` - Domain event types and creators
- `methods/` - Business logic (validation → domain → repo → events)
- `repo/` - Data access layer (Drizzle ORM)
- `consumer/` - Queue consumer (optional)

### 2. Result Type Pattern
Always use `Result<T, E>` for error handling:
```typescript
import { ok, err, type AsyncResult } from '@starter/lib/result'

async function createUser(input: CreateInput): AsyncResult<User, AppError> {
  if (!valid) return err(invalidArgument('Invalid email'))
  return ok(user)
}
```

### 3. Event Publishing Pattern
Events are published fire-and-forget via `ctx.waitUntil()`:
```typescript
eventBus.publish(userCreated(user, input.meta)).catch(err =>
  logger.error('Failed to publish event', err)
)
```

### 4. Request Tracing
Pass `meta` through all service calls:
```typescript
const meta = { requestId, traceId, source: 'gateway' }
await service.createUser({ ...input, meta })
```

### 5. Consumer Pattern
Use `createConsumer` for queue consumers:
```typescript
const consumer = createConsumer({ env, getLogger: () => logger })

consumer.on('user.created', async (event, ctx) => {
  ctx.logger.info('Handling user.created', { userId: event.payload.id })
})

export default {
  async queue(batch, env) {
    await consumer.processQueue(batch)
  }
}
```

## Getting Started

```bash
# 1. Install dependencies
pnpm install

# 2. Start PostgreSQL (requires Docker)
pnpm db:start

# 3. Run database migrations (REQUIRED before first run)
pnpm db:migrate

# 4. Start all services + web app
pnpm start
```

The app will be available at:
- **Web App**: http://localhost:3000
- **Gateway API**: http://localhost:8790/rpc
- **Drizzle Studio**: http://localhost:4983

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
pnpm db:migrate        # Apply migrations (run after schema changes)
pnpm db:studio         # Open Drizzle Studio

# Code quality
pnpm lint              # Check linting
pnpm lint:fix          # Fix linting issues
pnpm fmt               # Format code
pnpm test              # Run tests
pnpm typecheck         # TypeScript check

# Deployment
pnpm deploy:services:dev    # Deploy services to dev
pnpm deploy:consumers:dev   # Deploy consumers to dev
pnpm deploy:web:dev         # Deploy web app to dev
```

## Adding a New Service

1. Create service directory: `services/{name}/`
2. Copy structure from `services/users/`
3. Add schema to `services/pg/schema/`
4. Add events to `services/events/events.ts`
5. Add queue config to `services/events/topic/wrangler.toml`
6. Create consumer in `services/{name}/consumer/`
7. Add service binding in `services/gateway/wrangler.toml`
8. Add router in `services/gateway/routers/`
9. Add contracts to `packages/orpc-contracts/`
10. Update `scripts/dev-services.mjs` with new worker configs

## Adding a New Route (Frontend)

1. Create file in `apps/web/src/routes/` following the naming convention
2. Use `createFileRoute` to define the route
3. Use `useQuery`/`useMutation` with the `client` for data fetching
4. Routes are automatically generated on save (TanStack Router plugin)

## Naming Conventions

- **Services**: `@starter/{name}-service`
- **Consumers**: `@starter/{name}-consumer`
- **Tables**: Plural (`users`, `accounts`)
- **Primary Keys**: `{singularTable}Id` (`userId`, `accountId`)
- **Events**: `{entity}.{action}` (`user.created`, `account.updated`)
- **Schemas**: Each service gets its own PostgreSQL schema namespace

## Environment Variables

### Services (wrangler.toml)
- `HYPERDRIVE` - Database connection pooling
- `DOMAIN_EVENTS_QUEUE` - Central events queue
- `{SERVICE}_SERVICE` - Service bindings (gateway only)

### Web App
- `VITE_RPC_URL` - Gateway RPC endpoint (defaults to `/rpc` in dev)

## Error Codes

Standard error codes from `@starter/lib/errors`:
- `NOT_FOUND` - Resource doesn't exist
- `ALREADY_EXISTS` - Duplicate resource
- `INVALID_ARGUMENT` - Validation failed
- `INTERNAL` - Unexpected error
- `UNAUTHORIZED` - Authentication required

## Deployment

1. Create Cloudflare resources:
   - Hyperdrive connection to your PostgreSQL
   - Queues: `domain-events`, `users-events`, etc.
   - Pages project for web app

2. Update configuration:
   - `wrangler.toml` files with actual IDs
   - `apps/web/.env.production` with gateway URL

3. Deploy:
   ```bash
   pnpm deploy:services:dev
   pnpm deploy:consumers:dev
   pnpm deploy:web:dev
   ```
