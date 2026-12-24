import { createRouter } from '@/lib/hono/create-router'
import { authMiddleware } from '@/lib/hono/middleware/auth.middleware'
import { jsonBody } from '@/lib/hono/middleware/json-body.middleware'
import { pushKeyHandler, subscriptionHandler } from './alerts.handler'
import { subscriptionUpdate } from './alerts.validator'

const alertsRoute = createRouter()
  .get('/push', authMiddleware, pushKeyHandler)
  .post(
    '/push',
    authMiddleware,
    jsonBody(subscriptionUpdate, 'Unsupported push service'),
    subscriptionHandler,
  )
export default alertsRoute
export type AlertsRouteType = typeof alertsRoute
