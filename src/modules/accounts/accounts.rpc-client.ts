import { hc } from 'hono/client'
import type { AccountsRouteType } from './accounts.route'

export const accountsClient = hc<AccountsRouteType>('/api')
