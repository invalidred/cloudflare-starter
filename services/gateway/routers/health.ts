import { schemas } from '@starter/orpc-contracts'
import { publicProcedure } from '../orpc.ts'

export const healthRouter = {
  hello: publicProcedure
    .input(schemas.health.hello.input)
    .output(schemas.health.hello.output)
    .handler(async ({ input }) => {
      return { message: `Hello, ${input.name}!` }
    })
}
