'use client'
import { Login } from '@/modules/accounts/components/login'
import { useAudioUnlock } from '@/modules/alerts/use-alerts'
import { DispatchSession } from '@/modules/dispatch/components/dispatch-session'
import { useRefreshView, useView } from '@/modules/dispatch/use-dispatch'
import { Sprite } from './art'

export function AppShell() {
  const result = useView()
  const refresh = useRefreshView()
  useAudioUnlock()
  if (result.data === null) return <Login done={refresh} />
  if (!result.data)
    return (
      <div className="wait">
        <Sprite kind="vehicle" />
        {result.isError && <button onClick={() => void result.refetch()}>Offline. Subukan ulit</button>}
      </div>
    )
  return (
    <DispatchSession
      key={result.data.me.id}
      view={result.data}
      connected={!result.isError && result.fetchStatus !== 'paused'}
    />
  )
}
