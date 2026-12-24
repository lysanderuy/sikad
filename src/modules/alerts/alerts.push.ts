import { buildPushPayload } from '@block65/webcrypto-web-push'
import type { Subscription } from './alerts.validator'

type PushKeys = Pick<CloudflareEnv, 'VAPID_PUBLIC' | 'VAPID_PRIVATE'>
export type Alert = { title: string; body: string; urgent: boolean }
export async function notify(env: PushKeys, sub: Subscription, alert: Alert) {
  const payload = await buildPushPayload(
    { data: JSON.stringify(alert), options: { ttl: 30 } },
    { ...sub, expirationTime: null },
    { subject: 'mailto:pilot@sikad.test', publicKey: env.VAPID_PUBLIC, privateKey: env.VAPID_PRIVATE },
  )
  const res = await fetch(sub.endpoint, {
    ...payload,
    redirect: 'error',
    signal: AbortSignal.timeout(6000),
  })
  return res.status
}
