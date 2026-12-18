import type { ApiProps } from './contract'
import { request } from './network'
let audio: AudioContext | undefined
export function enableAudio() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume().catch(() => {})
}
export function chime() {
  if (!audio || audio.state !== 'running') return
  for (const [i, hz] of [660, 880, 990].entries()) {
    const start = audio.currentTime + i * 0.14
    const wave = audio.createOscillator(),
      volume = audio.createGain()
    wave.frequency.value = hz
    volume.gain.setValueAtTime(0.001, start)
    volume.gain.exponentialRampToValueAtTime(0.16, start + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.27)
    wave.connect(volume).connect(audio.destination)
    wave.start(start)
    wave.stop(start + 0.28)
  }
}
export async function alertStatus(): Promise<ApiProps['notifications']> {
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
    await request('push', existing)
    return 'on'
  }
  return 'off'
}
export async function turnOff() {
  if (!('serviceWorker' in navigator)) return
  const service = await navigator.serviceWorker.getRegistration()
  const existing = await service?.pushManager.getSubscription()
  if (existing) {
    await request('push', { remove: existing.endpoint })
    await existing.unsubscribe()
  }
}
export async function turnOn() {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return
  const { key } = await request<{ key: string }>('push')
  const service = await navigator.serviceWorker.ready
  const bytes = Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
    c.charCodeAt(0),
  )
  const sub = await service.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes })
  await request('push', sub)
}
