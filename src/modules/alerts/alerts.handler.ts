import type { AppContext, JsonContext } from '@/lib/hono/types'
import { alertsService } from './alerts.service'
import type { SubscriptionUpdate } from './alerts.validator'

export const pushKeyHandler = (c: AppContext) => c.json({ key: c.env.VAPID_PUBLIC })

export const subscriptionHandler = async (c: JsonContext<SubscriptionUpdate>) => {
  await alertsService.save(c.env, c.var.userId, c.req.valid('json'))
  return c.json({ ok: true })
}
