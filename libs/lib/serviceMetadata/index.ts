import { z } from 'zod'

export const requestMetaSchema = z.object({
  requestId: z.string().optional(),
  traceId: z.string().optional(),
  source: z.string().optional()
})

export type RequestMeta = z.infer<typeof requestMetaSchema>

export function withRequestMeta<T extends z.ZodRawShape>(schema: z.ZodObject<T>) {
  return schema.extend({
    meta: requestMetaSchema.optional()
  })
}

export interface ServiceResponse<T> {
  data: T
}

export function createServiceResponse<T>(data: T): ServiceResponse<T> {
  return { data }
}

export function generateRequestId(): string {
  return crypto.randomUUID()
}

export function generateTraceId(): string {
  return crypto.randomUUID()
}
