import { readJson } from '@/lib/hono/client'
import { alertsClient } from './alerts.rpc-client'
import type { Subscription, SubscriptionUpdate } from './alerts.validator'

export type AlertStatus = 'unsupported' | 'off' | 'on' | 'denied'
const save = async (json: SubscriptionUpdate) => readJson(await alertsClient.push.$post({ json }))
export async function alertStatus(): Promise<AlertStatus> {
  if (
    !window.isSecureContext ||
    !('Notification' in window) ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window)
  )
    return 'unsupported'
  const service = await navigator.serviceWorker.register('/sw.js')
  if (Notification.permission === 'denied') return 'denied'
  const existing = await service.pushManager.getSubscription()
  if (existing) {
    await save(existing.toJSON() as Subscription)
    return 'on'
  }
  return 'off'
}
export async function turnOff() {
  if (!('serviceWorker' in navigator)) return
  const service = await navigator.serviceWorker.getRegistration()
  const existing = await service?.pushManager.getSubscription()
  await existing?.unsubscribe().finally(() => save({ remove: existing.endpoint }).catch(() => {}))
}
export async function turnOn() {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return
  const { key } = await readJson<{ key: string }>(
    await alertsClient.push.$get({}, { init: { cache: 'no-store' } }),
  )
  const service = await navigator.serviceWorker.ready
  const bytes = Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
    c.charCodeAt(0),
  )
  const sub = await service.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes })
  await save(sub.toJSON() as Subscription)
}
