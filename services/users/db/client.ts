import { getConnectionString } from '@starter/lib/db'
import * as schema from '@starter/pg/schema'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import type { Env } from '../env.ts'

export function createDbClient(env: Env) {
  const connectionString = getConnectionString(env)
  const client = postgres(connectionString, {
    max: 5,
    fetch_types: false
  })
  return drizzle({ client, schema })
}

export type Database = ReturnType<typeof createDbClient>
