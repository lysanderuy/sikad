import { hc } from 'hono/client'
import type { AlertsRouteType } from './alerts.route'

export const alertsClient = hc<AlertsRouteType>('/api')
