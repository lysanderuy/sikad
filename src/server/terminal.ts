import { DurableObject } from 'cloudflare:workers'
import type { Bindings } from './auth'
import {
  initial,
  leaveShift,
  view,
  tick,
  events,
  apply,
  enroll,
  nextAlarm,
  type State,
} from '../dispatch'
import type { Action, Enrollment, Identity } from '../contract'
import { notify, type Subscription } from './push'

type Snapshot = State & { receipts?: string[] }
export class Terminal extends DurableObject<Bindings> {
  private async load() {
    const db = this.env.DB
    const raw = await db.prepare('SELECT data FROM terminal WHERE id=1').first<string>('data')
    const state: Snapshot = raw ? JSON.parse(raw) : initial()
    const roster = await db
      .prepare(
        'SELECT user.id, user.name, user.email, roster.enrollment FROM roster JOIN user USING(id)',
      )
      .all<Identity & { enrollment: string }>()
    for (const { enrollment, ...user } of roster.results) {
      if (!state.users.some((u) => u.id === user.id))
        enroll(state, user, JSON.parse(enrollment) as Enrollment)
    }
    return { state, raw }
  }
  private async sendPush(userId: string, title: string, body: string) {
    const rows = await this.env.DB.prepare('SELECT data FROM subscriptions WHERE user_id=?')
      .bind(userId)
      .all<{ data: string }>()
    await Promise.allSettled(
      rows.results.map(async (row) => {
        const sub: Subscription = JSON.parse(row.data)
        const status = await notify(this.env, sub, title, body)
        if (status === 404 || status === 410)
          await this.env.DB.prepare('DELETE FROM subscriptions WHERE endpoint=? AND user_id=?')
            .bind(sub.endpoint, userId)
            .run()
      }),
    )
  }
  private async update(userId?: string, action?: Action, key?: string, logout = false) {
    return this.ctx.blockConcurrencyWhile(async () => {
      const { state, raw } = await this.load()
      const now = Date.now()
      const before = structuredClone(state)
      tick(state, now)
      if (logout && userId) leaveShift(state, userId, now)
      let error: string | undefined
      if (action && userId) {
        const receipt = userId + ':' + key
        if (!state.receipts?.includes(receipt)) {
          try {
            apply(state, userId, action, now)
            if (action.type !== 'heartbeat')
              state.receipts = [...(state.receipts ?? []).slice(-255), receipt]
          } catch (e) {
            error = e instanceof Error ? e.message : 'Invalid action'
          }
        }
      }
      const data = JSON.stringify(state)
      const next = nextAlarm(state, now)
      if (next !== null && (await this.ctx.storage.getAlarm()) !== next)
        await this.ctx.storage.setAlarm(next)
      if (data !== raw) {
        await this.env.DB.prepare('INSERT OR REPLACE INTO terminal(id,data) VALUES (1,?)')
          .bind(data)
          .run()
        if (
          action?.type !== 'heartbeat' ||
          JSON.stringify(before.rides) !== JSON.stringify(state.rides) ||
          state.users.some((u) => state.presence[u.id].online !== before.presence[u.id].online)
        ) {
          for (const ws of this.ctx.getWebSockets()) {
            try {
              ws.send('refresh')
            } catch {
              ws.close()
            }
          }
        }
        for (const item of events(before, state))
          this.ctx.waitUntil(this.sendPush(item.userId, item.title, item.body))
      }
      if (!userId) return new Response(null, { status: 204 })
      if (!state.users.some((u) => u.id === userId))
        return Response.json({ error: 'Account setup incomplete' }, { status: 403 })
      return error ? Response.json({ error }, { status: 409 }) : Response.json(view(state, userId, now))
    })
  }
  async alarm() {
    await this.update()
  }
  async fetch(request: Request) {
    if (new URL(request.url).pathname === '/limit') {
      const { key } = await request.json<{ key: string }>()
      const bucket = Math.floor(Date.now() / 60000)
      const row = this.ctx.storage.sql
      row.exec(
        'CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, window INTEGER, count INTEGER)',
      )
      row.exec('DELETE FROM attempts WHERE window < ?', bucket)
      const { count } = row
        .exec<{ count: number }>(
          'INSERT INTO attempts VALUES (?,?,1) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count',
          key,
          bucket,
        )
        .one()
      return new Response(null, { status: count > 20 ? 429 : 204 })
    }
    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const [client, server] = Object.values(new WebSocketPair())
      this.ctx.acceptWebSocket(server)
      return new Response(null, { status: 101, webSocket: client })
    }
    const { id, action, key } = await request.json<{ id: string; action?: Action; key?: string }>()
    return this.update(id, action, key, new URL(request.url).pathname === '/logout')
  }
  webSocketMessage(ws: WebSocket) {
    ws.send('pong')
  }
  webSocketClose(ws: WebSocket, code: number) {
    ws.close(code === 1000 ? 1000 : 1001)
  }
}
