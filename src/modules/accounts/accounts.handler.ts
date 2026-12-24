import type { AppContext, JsonContext } from '@/lib/hono/types'
import { accountsService } from './accounts.service'
import type { LoginInput, RegistrationInput } from './accounts.validator'

const caller = (c: AppContext) => ({
  env: c.env,
  origin: new URL(c.req.url).origin,
  headers: c.req.raw.headers,
})
const signedIn = (cookie: string) =>
  new Response('{}', { headers: { 'content-type': 'application/json', 'set-cookie': cookie } })

export const loginHandler = async (c: JsonContext<LoginInput>) =>
  signedIn(await accountsService.login(caller(c), c.req.valid('json')))

export const registerHandler = async (c: JsonContext<RegistrationInput>) =>
  signedIn(await accountsService.register(caller(c), c.req.valid('json')))

export const logoutHandler = (c: AppContext) => accountsService.logout(caller(c))
