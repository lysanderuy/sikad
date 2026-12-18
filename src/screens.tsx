'use client'
import { useEffect, useState, useRef } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BellOff,
  Check,
  ChevronRight,
  Clock3,
  LogOut,
  MapPin,
  UsersRound,
  Navigation,
  Plus,
  X,
} from 'lucide-react'
import { Scene, Sprite } from './art'
import type { Address, ApiProps, Ride, SceneState } from './contract'
import s from './screens.module.css'

type Tab = 'home' | 'history' | 'account' | 'queue'
const addressText = (a: Address) =>
  [`Block ${a.block}`, `Lot ${a.lot}`, a.phase && `Phase ${a.phase}`].filter(Boolean).join(', ')
const stageText: Record<Ride['stage'], string> = {
  waiting: 'Naghihintay ng driver',
  offered: 'Tinatawag ang driver',
  accepted: 'Paparating na',
  arrived: 'Nandito na',
  riding: 'Nasa biyahe',
  completed: 'Tapos na',
  cancelled: 'Kinansela',
}
const date = (n: number) =>
  new Date(n).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

export function Screens({
  view,
  act,
  busy,
  connected,
  signOut,
  notifications,
  toggleNotifications,
}: ApiProps) {
  const [selectedTab, setTab] = useState<Tab>('home')
  const [editing, setEditing] = useState(false)
  const [destination, setDestination] = useState('Main Gate')
  const [other, setOther] = useState(false)
  const [address, setAddress] = useState<Address>(view.me.address)
  const [now, setNow] = useState(() => view.serverTime)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (editing) dialog.current?.showModal()
  }, [editing])
  useEffect(() => {
    if (view.active?.stage !== 'offered') return
    const base = performance.now()
    const timer = window.setInterval(() => setNow(view.serverTime + performance.now() - base), 250)
    return () => window.clearInterval(timer)
  }, [view.serverTime, view.active?.stage])
  const ride = view.active
  const driver = view.me.role === 'driver'
  const offered = driver && ride?.stage === 'offered'
  const tab = offered ? 'home' : selectedTab
  const expired = offered && (!connected || Math.max(now, view.serverTime) >= (ride.expiresAt ?? 0))
  useEffect(() => {
    if (offered) window.scrollTo(0, 0)
  }, [offered, ride?.id])
  const admin = view.me.role === 'admin'
  const pending = view.users.filter((u) => !u.approved && !u.suspended)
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
  const doRide = (
    step: 'accept' | 'decline' | 'cancel' | 'arrive' | 'start' | 'complete' | 'recover',
    id = ride?.id,
  ) => {
    if (id) void act({ type: 'ride', id, step })
  }
  const saveAddress = async () => {
    if (await act({ type: 'address', address })) setEditing(false)
  }
  const title =
    tab === 'history' ? 'Mga biyahe' : tab === 'account' ? 'Account' : tab === 'queue' ? 'Pila' : ''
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
            <Sprite kind={view.me.role} seed={view.me.id} size={42} />
          </button>
        </div>
      </header>
      <main className={s.main}>
        {tab !== 'home' && (
          <div className={s.pageHeading}>
            <button className={s.iconButton} aria-label="Back" onClick={() => setTab('home')}>
              <ArrowLeft size={21} />
            </button>
            <h1>{title}</h1>
          </div>
        )}
        {tab === 'home' && (
          <>
            <div className={s.scene}>
              <Scene
                state={scene}
                count={view.drivers.filter((d) => d.status === 'available').length}
                vehicle={ride?.vehicle}
              />
            </div>
            {!view.me.approved ? (
              <section className={s.section}>
                {view.me.suspended ? (
                  <>
                    <h2>Account suspended</h2>
                    <p>Makipag-ugnayan sa admin.</p>
                  </>
                ) : (
                  <>
                    <h2>Hintay lang tayo.</h2>
                    <p>For approval ang account mo.</p>
                  </>
                )}
              </section>
            ) : admin ? (
              <section className={s.section}>
                <div className={s.sectionTitle}>
                  <div>
                    <h2>Terminal</h2>
                  </div>
                </div>
                <h3>
                  For approval <span>{pending.length}</span>
                </h3>
                {pending.length === 0 && <p>Walang pending na account.</p>}
                {pending.map((u) => (
                  <div className={s.row} key={u.id}>
                    <Sprite kind={u.role === 'driver' ? 'driver' : 'homeowner'} seed={u.id} size={42} />
                    <div className={s.rowText}>
                      <strong>{u.name}</strong>
                      <small>
                        {u.role} {u.vehicle ? '#' + u.vehicle : addressText(u.address)} · {u.email}
                      </small>
                    </div>
                    <button
                      disabled={busy || !connected}
                      className={s.smallButton}
                      onClick={() => void act({ type: 'approve', id: u.id, value: true })}
                    >
                      Approve
                    </button>
                  </div>
                ))}
                <h3>Mga aktibong biyahe</h3>
                {!view.rides.length && <p>Walang aktibong biyahe.</p>}
                {view.rides
                  .filter((r) => !['completed', 'cancelled'].includes(r.stage))
                  .map((r) => (
                    <div className={s.row} key={r.id}>
                      <div className={s.rowText}>
                        <strong>
                          {r.residentName} → {r.destination}
                        </strong>
                        <small>
                          {stageText[r.stage]} · {r.driverName || 'Walang driver'}
                        </small>
                      </div>
                      <button
                        disabled={busy || !connected}
                        className={s.smallButton}
                        onClick={() => {
                          if (window.confirm('Cancel this ride?')) doRide('recover', r.id)
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  ))}
                <details>
                  <summary className={s.accountRow}>Mga account</summary>
                  {view.users
                    .filter((u) => (u.approved || u.suspended) && u.role !== 'admin')
                    .map((u) => (
                      <div key={u.id} className={s.row}>
                        <div className={s.rowText}>
                          <strong>{u.name}</strong>
                          <small>
                            {u.suspended ? 'Suspended' : u.role} · {u.email}
                          </small>
                        </div>
                        <button
                          disabled={busy || !connected}
                          className={s.smallButton}
                          onClick={() => {
                            if (
                              confirm(
                                u.suspended
                                  ? 'Restore access for ' + u.name + '?'
                                  : 'Suspend ' + u.name + ' and cancel their pending pickup?',
                              )
                            )
                              void act({ type: 'approve', id: u.id, value: !!u.suspended })
                          }}
                        >
                          {u.suspended ? 'Restore' : 'Suspend'}
                        </button>
                      </div>
                    ))}
                </details>
              </section>
            ) : driver ? (
              <section className={s.section}>
                <div className={s.sectionTitle}>
                  <h2>
                    {ride
                      ? (
                          {
                            offered: 'May pasundo',
                            accepted: 'Sunduin si ' + ride.residentName.split(' ')[0],
                            arrived: 'Nasa sakayan ka',
                            riding: 'Nasa biyahe',
                          } as Record<string, string>
                        )[ride.stage]
                      : view.walkIn
                        ? 'May pasahero'
                        : view.online
                          ? 'Nasa pila ka'
                          : 'Handa ka na?'}
                  </h2>
                  <span className={s.status}>{view.online ? '● ONLINE' : '○ OFFLINE'}</span>
                </div>
                {ride ? (
                  <>
                    <div className={s.trip}>
                      <div className={s.tripLine}>
                        <MapPin size={18} />
                        <div>
                          <small>Sakayan</small>
                          <strong>{addressText(ride.address)}</strong>
                          <span>
                            {ride.residentName}
                            {ride.address.landmark && ` · ${ride.address.landmark}`}
                          </span>
                        </div>
                      </div>
                      <div className={s.tripLine}>
                        <Navigation size={18} />
                        <div>
                          <small>Babaan</small>
                          <strong>{ride.destination}</strong>
                        </div>
                      </div>
                    </div>
                    {ride.stage === 'offered' && (
                      <>
                        <p>
                          <Clock3 size={16} />{' '}
                          {Math.max(
                            0,
                            Math.ceil(((ride.expiresAt || now) - Math.max(now, view.serverTime)) / 1000),
                          )}{' '}
                          sec para tumanggap
                        </p>
                        <button
                          className={s.primary}
                          disabled={busy || expired}
                          onClick={() => {
                            setTab('home')
                            doRide('accept')
                          }}
                        >
                          Tanggapin <ArrowRight size={19} />
                        </button>
                        <button
                          className={s.secondary}
                          disabled={busy || expired}
                          onClick={() => doRide('decline')}
                        >
                          Pass muna
                        </button>
                      </>
                    )}
                    {ride.stage === 'accepted' && (
                      <button
                        className={s.primary}
                        disabled={busy || !connected}
                        onClick={() => doRide('arrive')}
                      >
                        Nandito na ako <ArrowRight size={19} />
                      </button>
                    )}
                    {ride.stage === 'arrived' && (
                      <button
                        className={s.primary}
                        disabled={busy || !connected}
                        onClick={() => doRide('start')}
                      >
                        Simulan ang biyahe <ArrowRight size={19} />
                      </button>
                    )}
                    {ride.stage === 'riding' && (
                      <button
                        className={s.primary}
                        disabled={busy || !connected}
                        onClick={() => doRide('complete')}
                      >
                        Tapusin ang biyahe <Check size={19} />
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <p>
                      {view.walkIn
                        ? 'Walk-in'
                        : view.online
                          ? `Puwesto mo: ${view.drivers.find((d) => d.id === view.me.id)?.position ?? '—'}`
                          : 'Mag-online para sumali sa pila.'}
                    </p>
                    <button
                      className={s.primary}
                      disabled={busy || !connected || view.walkIn}
                      onClick={() => void act({ type: 'online', value: !view.online })}
                    >
                      {view.online ? 'Mag-offline' : 'Sumali sa pila'} <ArrowRight size={19} />
                    </button>
                    <button
                      className={s.secondary}
                      disabled={busy || !view.online || !connected}
                      onClick={() => void act({ type: 'walkIn', value: !view.walkIn })}
                    >
                      {view.walkIn ? 'Tapusin ang walk-in' : 'May walk-in na pasahero'}
                    </button>
                  </>
                )}
              </section>
            ) : (
              <section className={s.section}>
                {ride ? (
                  <>
                    <h2>
                      {ride.driverName && ['accepted', 'arrived'].includes(ride.stage)
                        ? `${ride.stage === 'arrived' ? 'Nandito na' : 'Paparating na'} si ${ride.driverName.split(' ')[0]}`
                        : stageText[ride.stage]}
                    </h2>
                    <p>
                      {ride.driverName
                        ? `${ride.driverName}${ride.vehicle ? ` · ${ride.vehicle}` : ''}`
                        : `Pang-${ride.position} sa naghihintay${view.drivers.every((d) => d.status === 'offline') ? ' · Walang online na driver' : available ? ' · Wala pang tumanggap' : ''}`}
                    </p>
                    <div className={s.trip}>
                      <div className={s.tripLine}>
                        <MapPin size={18} />
                        <div>
                          <small>Sakayan</small>
                          <strong>{addressText(ride.address)}</strong>
                        </div>
                      </div>
                      <div className={s.tripLine}>
                        <Navigation size={18} />
                        <div>
                          <small>Babaan</small>
                          <strong>{ride.destination}</strong>
                        </div>
                      </div>
                    </div>
                    {['waiting', 'offered', 'accepted', 'arrived'].includes(ride.stage) && (
                      <button
                        className={s.secondary}
                        disabled={busy || !connected}
                        onClick={() => doRide('cancel')}
                      >
                        Cancel pasundo
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      className={s.location}
                      onClick={() => {
                        setAddress(view.me.address)
                        setEditing(true)
                      }}
                    >
                      <MapPin size={20} />
                      <span>
                        <small>Sakayan</small>
                        <strong>{addressText(view.me.address)}</strong>
                        {view.me.address.landmark && <em>{view.me.address.landmark}</em>}
                      </span>
                      <span className={s.edit}>Edit</span>
                    </button>
                    <div className={s.fieldLabel}>Babaan</div>
                    <div className={s.choices}>
                      <button
                        className={!other ? s.selected : ''}
                        onClick={() => {
                          setOther(false)
                          setDestination('Main Gate')
                        }}
                      >
                        Main Gate
                      </button>
                      <button
                        className={other ? s.selected : ''}
                        onClick={() => {
                          setOther(true)
                          setDestination('')
                        }}
                      >
                        <Plus size={16} /> Iba pa
                      </button>
                    </div>
                    {other && (
                      <input
                        className={s.input}
                        value={destination}
                        onChange={(e) => setDestination(e.target.value)}
                        aria-label="Ibang babaan"
                        placeholder="Saan ang babaan?"
                        maxLength={64}
                      />
                    )}
                    <button
                      className={s.primary}
                      disabled={busy || !connected || !destination.trim()}
                      onClick={() => void act({ type: 'request', destination })}
                    >
                      Pasundo <ArrowRight size={20} />
                    </button>
                  </>
                )}
              </section>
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
        {tab === 'queue' && (
          <section className={s.section}>
            {[...view.drivers]
              .sort((a, b) => (a.position ?? 999) - (b.position ?? 999))
              .map((d) => (
                <div className={s.row} key={d.id}>
                  <span className={s.number}>{d.position ?? '–'}</span>
                  <Sprite kind="vehicle" seed={d.vehicle} size={42} />
                  <div className={s.rowText}>
                    <strong>{d.name}</strong>
                    <small>#{d.vehicle}</small>
                  </div>
                  <span className={d.status === 'available' ? s.available : s.muted}>
                    {
                      {
                        available: 'Available',
                        'on trip': 'On trip',
                        offline: 'Offline',
                        offered: 'Tinatawag',
                        'on pickup': 'Susundo',
                      }[d.status]
                    }
                  </span>
                </div>
              ))}
            {!view.drivers.length && <p>Wala pang driver.</p>}
          </section>
        )}
        {tab === 'history' && (
          <section className={s.section}>
            {view.history.length === 0 && <p>Wala pang biyahe dito.</p>}
            {[...view.history].reverse().map((r) => (
              <div className={s.historyRow} key={r.id}>
                <div>
                  <strong>{r.destination}</strong>
                  <small>
                    {date(r.createdAt)} ·{' '}
                    {driver || admin ? r.residentName : r.driverName || 'Walang driver'}
                  </small>
                </div>
                <span>{stageText[r.stage]}</span>
              </div>
            ))}
          </section>
        )}
        {tab === 'account' && (
          <section className={s.section}>
            <div className={s.profile}>
              <Sprite
                kind={admin ? 'admin' : driver ? 'driver' : 'homeowner'}
                seed={view.me.id}
                size={64}
              />
              <div>
                <h2>{view.me.name}</h2>
                <p>{view.me.email}</p>
              </div>
            </div>
            <div className={s.accountRow}>
              <span>Account</span>
              <strong>
                {view.me.role} ·{' '}
                {view.me.approved ? 'Approved' : view.me.suspended ? 'Suspended' : 'Pending'}
              </strong>
            </div>
            {!driver && !admin && !ride && view.me.approved && (
              <button
                className={s.accountRow}
                onClick={() => {
                  setAddress(view.me.address)
                  setEditing(true)
                }}
              >
                <span>Sakayan</span>
                <strong>
                  {addressText(view.me.address)} <ChevronRight size={16} />
                </strong>
              </button>
            )}
            <button
              className={s.accountRow}
              onClick={toggleNotifications}
              disabled={notifications === 'unsupported' || notifications === 'denied'}
            >
              <span>{notifications === 'on' ? <Bell size={18} /> : <BellOff size={18} />} Alerts</span>
              <strong>
                {notifications === 'on'
                  ? 'On'
                  : notifications === 'denied'
                    ? 'Blocked'
                    : notifications === 'unsupported'
                      ? 'Unavailable'
                      : 'Off'}{' '}
                <ChevronRight size={16} />
              </strong>
            </button>
            <button className={s.signOut} onClick={signOut}>
              <LogOut size={18} /> Sign out
            </button>
          </section>
        )}
      </main>
      {editing && (
        <dialog
          className={s.modal}
          ref={dialog}
          onCancel={() => setEditing(false)}
          aria-labelledby="address-title"
        >
          <div className={s.modalHeading}>
            <h2 id="address-title">Edit sakayan</h2>
            <button className={s.iconButton} onClick={() => setEditing(false)} aria-label="Close">
              <X size={20} />
            </button>
          </div>
          <div className={s.formGrid}>
            {(['block', 'lot', 'phase', 'landmark'] as const).map((key) => (
              <label key={key} className={key === 'landmark' ? s.full : ''}>
                {key === 'landmark'
                  ? 'Landmark (optional)'
                  : key === 'phase'
                    ? 'Phase (optional)'
                    : key === 'block'
                      ? 'Block'
                      : 'Lot'}
                <input
                  className={s.input}
                  value={address[key]}
                  onChange={(e) => setAddress({ ...address, [key]: e.target.value })}
                  maxLength={key === 'landmark' ? 140 : 64}
                />
              </label>
            ))}
          </div>
          <button
            className={s.primary}
            disabled={busy || !address.block.trim() || !address.lot.trim()}
            onClick={() => void saveAddress()}
          >
            Save sakayan <Check size={19} />
          </button>
        </dialog>
      )}
    </div>
  )
}
