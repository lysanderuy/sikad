import { hashPassword } from 'better-auth/crypto'
import { createAuth } from '@/lib/auth/auth'
import { ServiceError } from '@/lib/errors'
import type { Enrollment } from '@/modules/dispatch/dispatch.contract'
import { dispatchService } from '@/modules/dispatch/dispatch.service'
import type { LoginInput, RegistrationInput } from './accounts.validator'

type Caller = { env: CloudflareEnv; origin: string; headers: Headers }

async function createAccount(
  db: D1Database,
  name: string,
  email: string,
  password: string,
  enrollment: Enrollment,
) {
  const id = crypto.randomUUID()
  const now = Date.now()
  const hash = await hashPassword(password)
  try {
    await db.batch([
      db
        .prepare('INSERT INTO user(id,name,email,created_at,updated_at) VALUES (?,?,?,?,?)')
        .bind(id, name, email, now, now),
      db
        .prepare(
          "INSERT INTO account(id,account_id,provider_id,user_id,password,created_at,updated_at) VALUES (?,?,'credential',?,?,?,?)",
        )
        .bind(crypto.randomUUID(), id, id, hash, now, now),
      db.prepare('INSERT INTO roster VALUES (?,?)').bind(id, JSON.stringify(enrollment)),
    ])
    return id
  } catch (error) {
    if (error instanceof Error && error.message.includes('UNIQUE constraint failed: user.email'))
      return null
    throw error
  }
}
async function limitAttempts(env: CloudflareEnv, kind: string, subject: string) {
  if (!(await dispatchService.allowAttempt(env, kind + ':' + subject.toLowerCase())))
    throw new ServiceError(429, 'Please wait a minute before trying again.')
}
async function signIn({ env, origin, headers }: Caller, { email, password }: LoginInput) {
  const result = await createAuth(env, origin).api.signInEmail({
    body: { email, password },
    headers,
    asResponse: true,
  })
  return result.ok ? result.headers.get('set-cookie')! : null
}

export const accountsService = {
  async login(caller: Caller, input: LoginInput) {
    await limitAttempts(caller.env, 'login', input.email)
    const cookie = await signIn(caller, input)
    if (!cookie) throw new ServiceError(401, 'Check your email and password.')
    return cookie
  },
  async register(caller: Caller, input: RegistrationInput) {
    const { email, password, name, role, vehicle, block, lot, phase } = input
    if (role === 'driver' ? !vehicle : !block || !lot)
      throw new ServiceError(400, 'Missing pickup or vehicle number.')
    await limitAttempts(caller.env, 'register', 'pilot')
    const id = await createAccount(caller.env.DB, name, email.toLowerCase(), password, {
      role,
      approved: false,
      vehicle: role === 'driver' ? vehicle : '',
      address: { block, lot, phase, landmark: '' },
    })
    if (!id) throw new ServiceError(409, 'Email already registered. Please sign in.')
    const cookie = await signIn(caller, input)
    if (!cookie) throw new ServiceError(409, 'Account created. Sign in to continue.')
    await dispatchService.view(caller.env, id)
    return cookie
  },
  async logout({ env, origin, headers }: Caller) {
    const { api } = createAuth(env, origin)
    const session = await api.getSession({ headers })
    if (session && !(await dispatchService.leaveShift(env, session.user.id)))
      throw new ServiceError(503, 'Unable to leave shift')
    return api.signOut({ headers, asResponse: true })
  },
}
