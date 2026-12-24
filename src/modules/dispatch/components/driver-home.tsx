import { ArrowRight, Check, Clock3 } from 'lucide-react'
import type { ScreenProps } from '../dispatch.types'
import s from './screens.module.css'
import { TripDetails } from './trip-details'

export function DriverHome({
  view,
  busy,
  connected,
  act,
  doRide,
  now,
  expired,
  showHome,
}: ScreenProps & { now: number; expired: boolean; showHome: () => void }) {
  const ride = view.active
  return (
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
          <TripDetails ride={ride} showResident />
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
                  showHome()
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
            <button className={s.primary} disabled={busy || !connected} onClick={() => doRide('arrive')}>
              Nandito na ako <ArrowRight size={19} />
            </button>
          )}
          {ride.stage === 'arrived' && (
            <button className={s.primary} disabled={busy || !connected} onClick={() => doRide('start')}>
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
  )
}
