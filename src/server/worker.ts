import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { z } from 'zod'
import { createAccount, saveSubscription } from './accounts'
import { auth, type Bindings } from './auth'
import { actionSchema, type Enrollment } from '../contract'
import { endpoint, subscription } from './push'
export { Terminal } from './terminal'

const credentials = z.object({ email: z.email().max(254), password: z.string().min(10).max(128) })
const field = z.string().trim().min(1).max(64)
const registration = credentials.extend({
  name: field,
  role: z.enum(['homeowner', 'driver']),
  vehicle: z.string().trim().max(12),
  block: z.string().trim().max(64),
  lot: z.string().trim().max(64),
  phase: z.string().trim().max(64),
})
const command = z.object({ action: actionSchema, key: z.string().regex(/^[a-f0-9]{32}$/) })
const app = new Hono<{ Bindings: Bindings; Variables: { id: string } }>().basePath('/api')
app.use('*', bodyLimit({ maxSize: 16384 }))
app.use('*', async (c, next) => {
  const url = new URL(c.req.url)
  const origin = c.req.header('origin')
  if (
    !/^(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/.test(
      url.hostname,
    )
  )
    return c.json({ error: 'Local preview only' }, 403)
  if (
    (origin && origin !== url.origin) ||
    (!origin && c.req.method !== 'GET') ||
    (c.req.method === 'POST' && !c.req.header('content-type')?.startsWith('application/json'))
  )
    return c.json({ error: 'Invalid origin' }, 403)
  c.header('Cache-Control', 'private, no-store')
  await next()
})
async function limited(env: Bindings, kind: string, email: string) {
  const key = kind + ':' + email.toLowerCase()
  const stub = env.TERMINAL.getByName('village')
  const res = await stub.fetch('https://terminal/limit', {
    method: 'POST',
    body: JSON.stringify({ key }),
  })
  return !res.ok
}
app.post('/login', async (c) => {
  const data = credentials.safeParse(await c.req.json().catch(() => null))
  if (!data.success) return c.json({ error: 'Check your email and password.' }, 400)
  if (await limited(c.env, 'login', data.data.email))
    return c.json({ error: 'Please wait a minute before trying again.' }, 429)
  const api = auth(c.env, new URL(c.req.url).origin).api
  const result = await api.signInEmail({ body: data.data, headers: c.req.raw.headers, asResponse: true })
  if (!result.ok) return c.json({ error: 'Check your email and password.' }, 401)
  return new Response('{}', {
    headers: { 'content-type': 'application/json', 'set-cookie': result.headers.get('set-cookie')! },
  })
})
app.post('/register', async (c) => {
  const data = registration.safeParse(await c.req.json().catch(() => null))
  if (!data.success) return c.json({ error: 'Complete the required fields.' }, 400)
  const { email, password, name, role, vehicle, block, lot, phase } = data.data
  if (role === 'driver' ? !vehicle : !block || !lot)
    return c.json({ error: 'Missing pickup or vehicle number.' }, 400)
  const api = auth(c.env, new URL(c.req.url).origin).api
  if (await limited(c.env, 'register', 'pilot'))
    return c.json({ error: 'Please wait a minute before trying again.' }, 429)
  const enrollment: Enrollment = {
    role,
    approved: false,
    vehicle: role === 'driver' ? vehicle : '',
    address: { block, lot, phase, landmark: '' },
  }
  const id = await createAccount(c.env.DB, name, email.toLowerCase(), password, enrollment)
  if (!id) return c.json({ error: 'Email already registered. Please sign in.' }, 409)
  const result = await api.signInEmail({
    body: { email, password },
    headers: c.req.raw.headers,
    asResponse: true,
  })
  if (!result.ok) return c.json({ error: 'Account created. Sign in to continue.' }, 409)
  const stub = c.env.TERMINAL.getByName('village')
  await stub.fetch('https://terminal/', { method: 'POST', body: JSON.stringify({ id }) })
  return new Response('{}', {
    headers: { 'content-type': 'application/json', 'set-cookie': result.headers.get('set-cookie')! },
  })
})
app.post('/logout', async (c) => {
  const api = auth(c.env, new URL(c.req.url).origin).api
  const headers = c.req.raw.headers
  const session = await api.getSession({ headers })
  if (session) {
    const released = await c.env.TERMINAL.getByName('village').fetch('https://terminal/logout', {
      method: 'POST',
      body: JSON.stringify({ id: session.user.id }),
    })
    if (!released.ok) return c.json({ error: 'Unable to leave shift' }, 503)
  }
  return api.signOut({ headers, asResponse: true })
})
app.use('*', async (c, next) => {
  const result = await auth(c.env, new URL(c.req.url).origin).api.getSession({
    headers: c.req.raw.headers,
  })
  if (!result) return c.json({ error: 'Sign in' }, 401)
  c.set('id', result.user.id)
  await next()
})
export const routes = app
  .get('/view', (c) =>
    c.env.TERMINAL.getByName('village').fetch('https://terminal/', {
      method: 'POST',
      body: JSON.stringify({ id: c.var.id }),
    }),
  )
  .post('/act', async (c) => {
    const parsed = command.safeParse(await c.req.json().catch(() => null))
    if (!parsed.success) return c.json({ error: 'Check your entries.' }, 400)
    return c.env.TERMINAL.getByName('village').fetch('https://terminal/', {
      method: 'POST',
      body: JSON.stringify({ id: c.var.id, ...parsed.data }),
    })
  })
  .get('/live', (c) => {
    if (
      c.req.header('origin') !== new URL(c.req.url).origin ||
      c.req.header('upgrade')?.toLowerCase() !== 'websocket'
    )
      return c.json({ error: 'Expected a WebSocket' }, 400)
    return c.env.TERMINAL.getByName('village').fetch(c.req.raw)
  })
  .get('/push', (c) => c.json({ key: c.env.VAPID_PUBLIC }))
  .post('/push', async (c) => {
    const parsed = z
      .union([subscription, z.object({ remove: endpoint })])
      .safeParse(await c.req.json().catch(() => null))
    if (!parsed.success) return c.json({ error: 'Unsupported push service' }, 400)
    await saveSubscription(c.env.DB, c.var.id, parsed.data)
    return c.json({ ok: true })
  })
export type Routes = typeof routes
export default app
