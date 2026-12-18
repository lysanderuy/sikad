import { buildPushPayload } from '@block65/webcrypto-web-push'
import { z } from 'zod'
import type { Bindings } from './auth'

export const endpoint = z
  .string()
  .max(2048)
  .url()
  .refine((value) => {
    const url = new URL(value)
    return (
      url.protocol === 'https:' &&
      !url.port &&
      !url.username &&
      !url.password &&
      [
        'fcm.googleapis.com',
        'updates.push.services.mozilla.com',
        'web.push.apple.com',
        'push.services.mozilla.com',
      ].includes(url.hostname)
    )
  })
export const subscription = z.object({
  endpoint,
  keys: z.object({
    p256dh: z.string().regex(/^[a-zA-Z0-9_-]{87}$/),
    auth: z.string().regex(/^[a-zA-Z0-9_-]{22}$/),
  }),
})
export type Subscription = z.infer<typeof subscription>
export async function notify(env: Bindings, sub: Subscription, title: string, body: string) {
  const payload = await buildPushPayload(
    { data: JSON.stringify({ title, body }), options: { ttl: 30 } },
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
