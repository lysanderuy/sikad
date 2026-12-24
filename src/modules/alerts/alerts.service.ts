import { notify, type Alert } from './alerts.push'
import type { Subscription, SubscriptionUpdate } from './alerts.validator'

export const alertsService = {
  async save(env: CloudflareEnv, userId: string, data: SubscriptionUpdate) {
    if ('remove' in data)
      await env.DB.prepare('DELETE FROM subscriptions WHERE endpoint=? AND user_id=?')
        .bind(data.remove, userId)
        .run()
    else
      await env.DB.prepare('INSERT OR REPLACE INTO subscriptions VALUES (?,?,?)')
        .bind(data.endpoint, userId, JSON.stringify(data))
        .run()
  },
  async send(env: CloudflareEnv, userId: string, alert: Alert) {
    const rows = await env.DB.prepare('SELECT data FROM subscriptions WHERE user_id=?')
      .bind(userId)
      .all<{ data: string }>()
    const results = await Promise.allSettled(
      rows.results.map(async (row) => {
        const sub: Subscription = JSON.parse(row.data)
        const status = await notify(env, sub, alert)
        if (status === 404 || status === 410)
          await env.DB.prepare('DELETE FROM subscriptions WHERE endpoint=? AND user_id=?')
            .bind(sub.endpoint, userId)
            .run()
        else if (status >= 400) console.error('Push failed:', status)
      }),
    )
    for (const result of results)
      if (result.status === 'rejected')
        console.error('Push failed:', result.reason instanceof Error ? result.reason.name : 'unknown')
  },
}
