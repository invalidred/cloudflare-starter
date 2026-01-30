import { z } from 'zod'

// User schemas
export const userRpcSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime()
})

export type UserRpc = z.infer<typeof userRpcSchema>

// Contracts grouped by domain
export const schemas = {
  health: {
    hello: {
      input: z.object({ name: z.string() }),
      output: z.object({ message: z.string() })
    }
  },

  users: {
    list: {
      output: z.array(userRpcSchema)
    },
    get: {
      input: z.object({ userId: z.string().uuid() }),
      output: userRpcSchema
    },
    create: {
      input: z.object({
        email: z.string().email(),
        name: z.string().min(1).optional()
      }),
      output: userRpcSchema
    },
    update: {
      input: z.object({
        userId: z.string().uuid(),
        email: z.string().email().optional(),
        name: z.string().min(1).optional().nullable()
      }),
      output: userRpcSchema
    },
    delete: {
      input: z.object({ userId: z.string().uuid() }),
      output: userRpcSchema
    }
  }
} as const
