import { createRouter } from '@/lib/hono/create-router'
import { authMiddleware } from '@/lib/hono/middleware/auth.middleware'
import { jsonBody } from '@/lib/hono/middleware/json-body.middleware'
import { commandSchema } from './dispatch.contract'
import { actHandler, liveHandler, viewHandler } from './dispatch.handler'

const dispatchRoute = createRouter()
  .get('/view', authMiddleware, viewHandler)
  .post('/act', authMiddleware, jsonBody(commandSchema, 'Check your entries.'), actHandler)
  .get('/live', authMiddleware, liveHandler)
export default dispatchRoute
export type DispatchRouteType = typeof dispatchRoute
