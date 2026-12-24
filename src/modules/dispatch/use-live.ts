import { useEffect } from 'react'
import type { View } from './dispatch.contract'
import { sendAction, useRefreshView } from './use-dispatch'

export function useLiveUpdates(userId: string) {
  const refresh = useRefreshView()
  useEffect(() => {
    let stopped = false,
      sock: WebSocket | undefined,
      retry: number
    function connect() {
      if (stopped) return
      const socket = new WebSocket(
        (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/live',
      )
      sock = socket
      socket.onopen = refresh
      socket.onmessage = (e) => {
        if (e.data === 'refresh') refresh()
      }
      socket.onclose = () => {
        if (!stopped) retry = window.setTimeout(connect, 3000)
      }
    }
    connect()
    const pulse = window.setInterval(() => {
      if (sock?.readyState === 1) sock.send('ping')
    }, 25000)
    window.addEventListener('pageshow', refresh)
    return () => {
      stopped = true
      clearTimeout(retry)
      clearInterval(pulse)
      sock?.close()
      window.removeEventListener('pageshow', refresh)
    }
  }, [refresh, userId])
}
export function useHeartbeat(active: boolean) {
  const refresh = useRefreshView()
  useEffect(() => {
    if (!active) return
    const beat = () => void sendAction({ type: 'heartbeat' }).catch(refresh)
    const onVisible = () => {
      if (document.visibilityState === 'visible') beat()
    }
    beat()
    const timer = window.setInterval(beat, 20000)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [active, refresh])
}
export function useOfferExpiry({ active, serverTime }: View) {
  const refresh = useRefreshView()
  const expiresAt = active?.expiresAt
  useEffect(() => {
    if (!expiresAt) return
    const t = setTimeout(refresh, Math.max(1, expiresAt - serverTime + 100))
    return () => clearTimeout(t)
  }, [expiresAt, serverTime, refresh])
}
