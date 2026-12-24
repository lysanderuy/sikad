import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { readJson } from '@/lib/hono/client'
import type { Action, View } from './dispatch.contract'
import { dispatchClient } from './dispatch.rpc-client'

const queryKey = ['view']

async function fetchView(signal: AbortSignal) {
  const response = await dispatchClient.view.$get({}, { init: { signal, cache: 'no-store' } })
  if (response.status === 401) return null
  return readJson<View>(response)
}
export async function sendAction(action: Action) {
  const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
  return readJson<View>(await dispatchClient.act.$post({ json: { action, key } }))
}

export function useView() {
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchView(signal),
    retry: 1,
    refetchInterval: (q) => (q.state.data === null ? false : 15000),
  })
}
export function useRefreshView() {
  const client = useQueryClient()
  return useCallback(() => void client.invalidateQueries({ queryKey }), [client])
}
export function useClearView() {
  const client = useQueryClient()
  return async () => {
    await client.cancelQueries({ queryKey })
    client.setQueryData(queryKey, null)
  }
}
export function useAct(onError: (message: string) => void) {
  const client = useQueryClient()
  const [busy, setBusy] = useState(false)
  async function act(action: Action) {
    if (busy) return false
    setBusy(true)
    try {
      const next = await sendAction(action)
      await client.cancelQueries({ queryKey })
      client.setQueryData(queryKey, (old: View | null | undefined) =>
        old === null || (old && old.serverTime > next.serverTime) ? old : next,
      )
      return true
    } catch (err) {
      onError((err as Error).message)
      return false
    } finally {
      setBusy(false)
      void client.invalidateQueries({ queryKey })
    }
  }
  return { busy, act }
}
