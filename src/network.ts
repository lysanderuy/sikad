import { hc } from 'hono/client'
import type { Routes } from './server/worker'
import type { Action, View } from './contract'

export async function read<T>(response: { ok: boolean; json: () => Promise<unknown> }): Promise<T> {
  const data = await response.json().catch(() => null)
  if (!response.ok || !data)
    throw new Error((data as { error?: string } | null)?.error || 'Hindi makakonekta. Subukan ulit.')
  return data as T
}
export async function request<T>(path: string, body?: unknown) {
  return read<T>(
    await fetch(
      '/api/' + path,
      body === undefined
        ? { cache: 'no-store' }
        : {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          },
    ),
  )
}
export async function current(signal: AbortSignal) {
  const api = hc<Routes>(location.origin)
  const response = await api.api.view.$get({}, { init: { signal, cache: 'no-store' } })
  if (response.status === 401) return null
  return read<View>(response)
}
export function command(action: Action) {
  const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
  return request<View>('act', { action, key })
}
