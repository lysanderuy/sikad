import { useEffect, useState } from 'react'
import { useAccounts } from '@/modules/accounts/use-accounts'
import { useAlerts, useChime } from '@/modules/alerts/use-alerts'
import type { View } from '../dispatch.contract'
import { useAct, useClearView } from '../use-dispatch'
import { useHeartbeat, useLiveUpdates, useOfferExpiry } from '../use-live'
import { DispatchScreens } from './dispatch-screens'

export function DispatchSession({ view, connected }: { view: View; connected: boolean }) {
  const [toast, message] = useState('')
  const { busy, act } = useAct(message)
  const { logout } = useAccounts()
  const { notifications, toggleNotifications, disableAlerts, refreshAlerts } = useAlerts(message)
  const clearView = useClearView()
  const driver = view.me.role === 'driver'
  const ride = view.active
  useLiveUpdates(view.me.id)
  useHeartbeat(driver && view.online)
  useChime(
    ride?.id + ':' + ride?.stage,
    !!ride && (driver ? ride.stage === 'offered' : ['accepted', 'arrived'].includes(ride.stage)),
  )
  useOfferExpiry(view)
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => message(''), 4000)
      return () => clearTimeout(t)
    }
  }, [toast])
  async function signOut() {
    try {
      await disableAlerts().catch(() => {})
      await logout()
      await clearView()
    } catch {
      message('Could not sign out. Retry.')
      void refreshAlerts()
    }
  }
  return (
    <>
      <DispatchScreens
        key={driver && ride?.stage === 'offered' ? ride.id : 'screens'}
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
