import { createMiddleware } from 'hono/factory'
import { createAuth } from '@/lib/auth/auth'
import { ServiceError } from '@/lib/errors'
import type { AppBindings } from '../types'

export const authMiddleware = createMiddleware<AppBindings>(async (c, next) => {
  const session = await createAuth(c.env, new URL(c.req.url).origin).api.getSession({
    headers: c.req.raw.headers,
  })
  if (!session) throw new ServiceError(401, 'Sign in')
  c.set('userId', session.user.id)
  await next()
})
