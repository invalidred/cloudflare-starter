export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export interface LogFields {
  [key: string]: unknown
}

export interface Logger {
  debug(message: string, fields?: LogFields): void
  info(message: string, fields?: LogFields): void
  warn(message: string, fields?: LogFields): void
  error(message: string, error?: Error | unknown, fields?: LogFields): void
  child(extraFields: LogFields): Logger
}

const REDACTED_KEYS = new Set([
  'password',
  'token',
  'authorization',
  'secret',
  'apiKey',
  'api_key',
  'accessToken',
  'access_token',
  'refreshToken',
  'refresh_token'
])

function redactSensitive(obj: unknown, seen = new WeakSet()): unknown {
  if (obj === null || obj === undefined) return obj
  if (typeof obj !== 'object') return obj

  if (seen.has(obj as object)) return '[Circular]'
  seen.add(obj as object)

  if (Array.isArray(obj)) {
    return obj.map((item) => redactSensitive(item, seen))
  }

  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    if (REDACTED_KEYS.has(key.toLowerCase())) {
      result[key] = '[REDACTED]'
    } else if (typeof value === 'object' && value !== null) {
      result[key] = redactSensitive(value, seen)
    } else {
      result[key] = value
    }
  }
  return result
}

function formatError(error: Error | unknown): Record<string, unknown> {
  if (error instanceof Error) {
    return {
      errorName: error.name,
      errorMessage: error.message,
      errorStack: error.stack
    }
  }
  return { errorMessage: String(error) }
}

export interface LoggerConfig {
  service: string
  env?: string
  version?: string
  minLevel?: LogLevel
}

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3
}

export function createLogger(config: LoggerConfig, baseFields: LogFields = {}): Logger {
  const { service, env, version, minLevel = 'debug' } = config
  const minLevelNum = LOG_LEVELS[minLevel]

  const log = (level: LogLevel, message: string, fields?: LogFields, error?: Error | unknown) => {
    if (LOG_LEVELS[level] < minLevelNum) return

    const entry: Record<string, unknown> = {
      timestamp: new Date().toISOString(),
      level,
      service,
      message,
      ...baseFields,
      ...(fields ? (redactSensitive(fields) as Record<string, unknown>) : {})
    }

    if (env) entry.env = env
    if (version) entry.version = version
    if (error) Object.assign(entry, formatError(error))

    const output = JSON.stringify(entry)

    switch (level) {
      case 'debug':
        console.debug(output)
        break
      case 'info':
        console.info(output)
        break
      case 'warn':
        console.warn(output)
        break
      case 'error':
        console.error(output)
        break
    }
  }

  return {
    debug: (message, fields) => log('debug', message, fields),
    info: (message, fields) => log('info', message, fields),
    warn: (message, fields) => log('warn', message, fields),
    error: (message, error, fields) => log('error', message, fields, error),
    child: (extraFields) => createLogger(config, { ...baseFields, ...extraFields })
  }
}

export function createServiceLogger(
  env: { ENV?: string; VERSION?: string },
  service: string
): Logger {
  return createLogger({
    service,
    env: env.ENV,
    version: env.VERSION,
    minLevel: env.ENV === 'production' ? 'info' : 'debug'
  })
}
