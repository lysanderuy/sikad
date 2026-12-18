'use client'
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, useEffect, useRef } from 'react'
import type { Action, ApiProps, View } from '../contract'
import { current, request, command } from '../network'
import { Login } from '../login'
import { Screens } from '../screens'
import { enableAudio, chime, alertStatus, turnOn, turnOff } from '../alerts'
import { Sprite } from '../art'

const queryKey = ['view']
export default function App() {
  const [client] = useState(() => new QueryClient())
  return (
    <QueryClientProvider client={client}>
      <Pilot />
    </QueryClientProvider>
  )
}
function Pilot() {
  const client = useQueryClient()
  const result = useQuery({
    queryKey,
    queryFn: ({ signal }) => current(signal),
    retry: 1,
    refetchInterval: (q) => (q.state.data === null ? false : 15000),
  })
  useEffect(() => {
    window.addEventListener('pointerdown', enableAudio)
    window.addEventListener('keydown', enableAudio)
    return () => {
      window.removeEventListener('pointerdown', enableAudio)
      window.removeEventListener('keydown', enableAudio)
    }
  }, [])
  if (result.data === null) return <Login done={() => void client.invalidateQueries({ queryKey })} />
  if (!result.data)
    return (
      <div className="wait">
        <Sprite kind="vehicle" />
        {result.isError && <button onClick={() => void result.refetch()}>Offline. Subukan ulit</button>}
      </div>
    )
  return (
    <Session
      key={result.data.me.id}
      view={result.data}
      connected={!result.isError && result.fetchStatus !== 'paused'}
    />
  )
}
function Session({ view, connected }: { view: View; connected: boolean }) {
  const [busy, setBusy] = useState(false)
  const [toast, message] = useState('')
  const [notifications, setNotifications] = useState<ApiProps['notifications']>('unsupported')
  const client = useQueryClient()
  const last = useRef<string>('')
  const id = view.me.id
  const driver = view.me.role === 'driver'
  const online = view.online
  useEffect(() => {
    let stopped = false,
      sock: WebSocket | undefined,
      retry: number
    const refresh = () => void client.invalidateQueries({ queryKey })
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
  }, [client, id])
  useEffect(() => {
    if (!driver || !online) return
    const beat = () =>
      void command({ type: 'heartbeat' }).catch(() => client.invalidateQueries({ queryKey }))
    const timer = window.setInterval(beat, 20000)
    return () => clearInterval(timer)
  }, [driver, online, client])
  useEffect(() => {
    alertStatus()
      .then(setNotifications)
      .catch(() => setNotifications('unsupported'))
  }, [])
  useEffect(() => {
    const r = view.active
    const k = r?.id + ':' + r?.stage
    if (
      k !== last.current &&
      r &&
      ((driver && r.stage === 'offered') || (!driver && ['accepted', 'arrived'].includes(r.stage)))
    )
      chime()
    last.current = k
  }, [driver, view.active])
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => message(''), 4000)
      return () => clearTimeout(t)
    }
  }, [toast])
  useEffect(() => {
    if (!view.active?.expiresAt) return
    const t = setTimeout(
      () => void client.invalidateQueries({ queryKey }),
      Math.max(1, view.active.expiresAt - view.serverTime + 100),
    )
    return () => clearTimeout(t)
  }, [view.active?.expiresAt, view.serverTime, client])
  async function act(action: Action) {
    if (busy) return false
    setBusy(true)
    try {
      const next = await command(action)
      await client.cancelQueries({ queryKey })
      client.setQueryData(queryKey, (old: View | null | undefined) =>
        old && old.serverTime > next.serverTime ? old : next,
      )
      return true
    } catch (err) {
      message((err as Error).message)
      return false
    } finally {
      setBusy(false)
      void client.invalidateQueries({ queryKey })
    }
  }
  async function signOut() {
    try {
      await turnOff().catch(() => {})
      await request('logout', {})
      await client.cancelQueries({ queryKey })
      client.setQueryData(queryKey, null)
    } catch {
      message('Could not sign out. Retry.')
    }
  }
  async function toggleNotifications() {
    try {
      if (notifications === 'on') await turnOff()
      else await turnOn()
      setNotifications(await alertStatus())
    } catch {
      message('Could not update alerts.')
    }
  }
  return (
    <>
      <Screens
        key={driver && view.active?.stage === 'offered' ? view.active.id : 'screens'}
        {...{ view, busy, act, connected, signOut, toggleNotifications, notifications }}
      />
      {toast && (
        <div className="toast" role="alert">
          {toast}
        </div>
      )}
    </>
  )
}
