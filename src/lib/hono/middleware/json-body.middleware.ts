import type { MiddlewareHandler } from 'hono'
import type { z } from 'zod'
import { ServiceError } from '@/lib/errors'
import type { AppBindings } from '../types'

export const jsonBody =
  <S extends z.ZodType<object>>(
    schema: S,
    message: string,
  ): MiddlewareHandler<AppBindings, string, { in: { json: z.input<S> }; out: { json: z.output<S> } }> =>
  async (c, next) => {
    const parsed = schema.safeParse(await c.req.json().catch(() => null))
    if (!parsed.success) throw new ServiceError(400, message)
    c.req.addValidatedData('json', parsed.data)
    await next()
  }
