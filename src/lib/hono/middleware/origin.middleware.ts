import { createMiddleware } from 'hono/factory'
import { ServiceError } from '@/lib/errors'
import type { AppBindings } from '../types'

const LOCAL_HOST =
  /^(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/

export const originGuard = createMiddleware<AppBindings>(async (c, next) => {
  const url = new URL(c.req.url)
  const origin = c.req.header('origin')
  if (!LOCAL_HOST.test(url.hostname)) throw new ServiceError(403, 'Local preview only')
  if (
    (origin && origin !== url.origin) ||
    (!origin && c.req.method !== 'GET') ||
    (c.req.method === 'POST' && !c.req.header('content-type')?.startsWith('application/json'))
  )
    throw new ServiceError(403, 'Invalid origin')
  await next()
  if (c.res.status !== 101) c.header('Cache-Control', 'private, no-store')
})
