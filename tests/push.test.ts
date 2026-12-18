import { it, expect, vi } from 'vitest'
import { createECDH, randomBytes } from 'node:crypto'
import { notify, subscription } from '../src/server/push'
import type { Bindings } from '../src/server/auth'

it('builds an encrypted 30-second Web Push with a local VAPID key', async () => {
  const server = createECDH('prime256v1')
  const device = createECDH('prime256v1')
  const env = {
    VAPID_PUBLIC: server.generateKeys().toString('base64url'),
    VAPID_PRIVATE: server.getPrivateKey().toString('base64url'),
  } as Bindings
  const sub = subscription.parse({
    endpoint: 'https://fcm.googleapis.com/fcm/send/local-test',
    keys: {
      auth: randomBytes(16).toString('base64url'),
      p256dh: device.generateKeys().toString('base64url'),
    },
  })
  expect(subscription.safeParse({ ...sub, endpoint: 'https://invalid.test/' }).success).toBe(false)
  const fake = vi.fn(async (_input: unknown, init: RequestInit) => {
    const headers = new Headers(init.headers)
    expect(headers.get('TTL')).toBe('30')
    expect(headers.get('authorization')).toMatch(/vapid/i)
    expect(headers.get('Content-Encoding')).toBe('aes128gcm')
    expect(await new Response(init.body).text()).not.toContain('May pasundo')
    return new Response(null, { status: 201 })
  })
  vi.stubGlobal('fetch', fake)
  try {
    expect(await notify(env, sub, 'Sikad', 'May pasundo')).toBe(201)
    expect(fake).toHaveBeenCalledOnce()
  } finally {
    vi.unstubAllGlobals()
  }
})
