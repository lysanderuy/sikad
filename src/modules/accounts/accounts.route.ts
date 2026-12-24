import { createRouter } from '@/lib/hono/create-router'
import { jsonBody } from '@/lib/hono/middleware/json-body.middleware'
import { loginHandler, logoutHandler, registerHandler } from './accounts.handler'
import { loginSchema, registrationSchema } from './accounts.validator'

const accountsRoute = createRouter()
  .post('/login', jsonBody(loginSchema, 'Check your email and password.'), loginHandler)
  .post('/register', jsonBody(registrationSchema, 'Complete the required fields.'), registerHandler)
  .post('/logout', logoutHandler)
export default accountsRoute
export type AccountsRouteType = typeof accountsRoute
