import { z } from 'zod'

const endpoint = z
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
export const subscriptionUpdate = z.union([subscription, z.object({ remove: endpoint })])
export type SubscriptionUpdate = z.infer<typeof subscriptionUpdate>
