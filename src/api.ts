import { bodyLimit } from 'hono/body-limit'
import { createRouter } from '@/lib/hono/create-router'
import { originGuard } from '@/lib/hono/middleware/origin.middleware'
import { onError } from '@/lib/hono/on-error'
import accountsRoute from '@/modules/accounts/accounts.route'
import alertsRoute from '@/modules/alerts/alerts.route'
import dispatchRoute from '@/modules/dispatch/dispatch.route'

export const api = createRouter().basePath('/api')
api.onError(onError)
api.use('*', bodyLimit({ maxSize: 16384 }))
api.use('*', originGuard)
api.route('/', accountsRoute)
api.route('/', dispatchRoute)
api.route('/', alertsRoute)
