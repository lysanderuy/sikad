import { hc } from 'hono/client'
import type { DispatchRouteType } from './dispatch.route'

export const dispatchClient = hc<DispatchRouteType>('/api')
