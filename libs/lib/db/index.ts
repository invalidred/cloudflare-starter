export interface HyperdriveEnv {
  HYPERDRIVE?: {
    connectionString: string
  }
  DATABASE_URL?: string
}

export function getConnectionString(env: HyperdriveEnv): string {
  if (env.HYPERDRIVE) {
    return env.HYPERDRIVE.connectionString
  }
  if (env.DATABASE_URL) {
    return env.DATABASE_URL
  }
  throw new Error('No database connection configured. Set HYPERDRIVE or DATABASE_URL.')
}
