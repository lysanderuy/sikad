import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { drizzle } from 'drizzle-orm/d1'
import * as schema from './schema'
import type { Terminal } from './terminal'
export interface Bindings {
  DB: D1Database
  TERMINAL: DurableObjectNamespace<Terminal>
  AUTH_SECRET: string
  VAPID_PUBLIC: string
  VAPID_PRIVATE: string
}
export function auth(env: Bindings, origin: string) {
  return betterAuth({
    appName: 'Sikad',
    baseURL: origin,
    secret: env.AUTH_SECRET,
    database: drizzleAdapter(drizzle(env.DB, { schema }), { provider: 'sqlite', schema }),
    emailAndPassword: { enabled: true, minPasswordLength: 10, maxPasswordLength: 128 },
    session: { expiresIn: 604800, disableSessionRefresh: true },
    advanced: { cookiePrefix: 'sikad', useSecureCookies: origin.startsWith('https:') },
  })
}
