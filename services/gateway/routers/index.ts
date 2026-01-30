import { healthRouter } from './health.ts'
import { usersRouter } from './users.ts'

export const router = {
  health: healthRouter,
  users: usersRouter
}

export type AppRouter = typeof router
