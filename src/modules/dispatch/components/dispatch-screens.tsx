import { useEffect, useState } from 'react'
import { ArrowLeft, ChevronRight, Clock3, UsersRound } from 'lucide-react'
import { Scene, Sprite, type SceneState } from '@/components/shared/art'
import type { AlertStatus } from '@/modules/alerts/use-alerts'
import type { Action, Address, View } from '../dispatch.contract'
import type { RideStep, TripChoice } from '../dispatch.types'
import { AccessNotice } from './access-notice'
import { AccountTab } from './account-tab'
import { AddressDialog } from './address-dialog'
import { AdminHome } from './admin-home'
import { DriverHome } from './driver-home'
import { HistoryTab } from './history-tab'
import { HomeownerHome } from './homeowner-home'
import { QueueTab } from './queue-tab'
import s from './screens.module.css'

type Tab = 'home' | 'history' | 'account' | 'queue'
const titles: Record<Tab, string> = {
  home: '',
  history: 'Mga biyahe',
  account: 'Account',
  queue: 'Pila',
}
type Props = {
  view: View
  act: (action: Action) => Promise<boolean>
  busy: boolean
  connected: boolean
  signOut: () => void
  notifications: AlertStatus
  toggleNotifications: () => void
}
export function DispatchScreens({
  view,
  act,
  busy,
  connected,
  signOut,
  notifications,
  toggleNotifications,
}: Props) {
  const [selectedTab, setTab] = useState<Tab>('home')
  const [editing, setEditing] = useState(false)
  const [trip, setTrip] = useState<TripChoice>({ destination: 'Main Gate', other: false })
  const [address, setAddress] = useState<Address>(view.me.address)
  const [now, setNow] = useState(() => view.serverTime)
  useEffect(() => {
    if (view.active?.stage !== 'offered') return
    const base = performance.now()
    const timer = window.setInterval(() => setNow(view.serverTime + performance.now() - base), 250)
    return () => window.clearInterval(timer)
  }, [view.serverTime, view.active?.stage])
  const ride = view.active
  const { role } = view.me
  const offered = role === 'driver' && ride?.stage === 'offered'
  const tab = offered ? 'home' : selectedTab
  const expired = offered && (!connected || Math.max(now, view.serverTime) >= (ride.expiresAt ?? 0))
  useEffect(() => {
    if (offered) window.scrollTo(0, 0)
  }, [offered, ride?.id])
  const available = view.drivers.filter((d) => d.status === 'available').length
  const scene: SceneState = !ride
    ? available
      ? 'terminal'
      : 'empty'
    : ride.stage === 'arrived'
      ? 'arrived'
      : ride.stage === 'riding'
        ? 'riding'
        : ride.stage === 'accepted'
          ? 'driving'
          : 'waiting'
  const doRide = (step: RideStep, id = ride?.id) => {
    if (id) void act({ type: 'ride', id, step })
  }
  const editAddress = () => {
    setAddress(view.me.address)
    setEditing(true)
  }
  const saveAddress = async () => {
    if (await act({ type: 'address', address })) setEditing(false)
  }
  const screen = { view, busy, connected, act, doRide }
  return (
    <div className={s.app}>
      <header className={s.header}>
        <button className={s.brand} onClick={() => setTab('home')} aria-label="Sikad home">
          <Sprite kind="vehicle" size={42} />
          <span>Sikad</span>
        </button>
        <div className={s.headerRight}>
          {!connected && <span className={s.offline}>Offline</span>}
          <button
            className={s.iconButton}
            disabled={offered}
            aria-label="Account"
            onClick={() => setTab('account')}
          >
            <Sprite kind={role} seed={view.me.id} size={42} />
          </button>
        </div>
      </header>
      <main className={s.main}>
        {tab !== 'home' && (
          <div className={s.pageHeading}>
            <button className={s.iconButton} aria-label="Back" onClick={() => setTab('home')}>
              <ArrowLeft size={21} />
            </button>
            <h1>{titles[tab]}</h1>
          </div>
        )}
        {tab === 'home' && (
          <>
            <div className={s.scene}>
              <Scene state={scene} count={available} vehicle={ride?.vehicle} />
            </div>
            {!view.me.approved ? (
              <AccessNotice suspended={view.me.suspended} />
            ) : role === 'admin' ? (
              <AdminHome {...screen} />
            ) : role === 'driver' ? (
              <DriverHome {...screen} now={now} expired={expired} showHome={() => setTab('home')} />
            ) : (
              <HomeownerHome
                {...screen}
                available={available}
                trip={trip}
                setTrip={setTrip}
                editAddress={editAddress}
              />
            )}
            {view.me.approved && !offered && (
              <div className={s.bottomLinks}>
                <button onClick={() => setTab('queue')}>
                  <UsersRound size={19} /> Pila <strong>{available} available</strong>
                  <ChevronRight size={18} />
                </button>
                <button onClick={() => setTab('history')}>
                  <Clock3 size={18} /> Mga biyahe <ChevronRight size={18} />
                </button>
              </div>
            )}
          </>
        )}
        {tab === 'queue' && <QueueTab drivers={view.drivers} />}
        {tab === 'history' && <HistoryTab view={view} />}
        {tab === 'account' && (
          <AccountTab
            view={view}
            notifications={notifications}
            toggleNotifications={toggleNotifications}
            signOut={signOut}
            editAddress={editAddress}
          />
        )}
      </main>
      {editing && (
        <AddressDialog
          address={address}
          setAddress={setAddress}
          busy={busy}
          save={() => void saveAddress()}
          close={() => setEditing(false)}
        />
      )}
    </div>
  )
}
