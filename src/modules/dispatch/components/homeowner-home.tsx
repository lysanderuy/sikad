import { ArrowRight, MapPin, Plus } from 'lucide-react'
import { addressText, stageText } from '../dispatch.labels'
import type { ScreenProps, TripChoice } from '../dispatch.types'
import s from './screens.module.css'
import { TripDetails } from './trip-details'

export function HomeownerHome({
  view,
  busy,
  connected,
  act,
  doRide,
  available,
  trip,
  setTrip,
  editAddress,
}: ScreenProps & {
  available: number
  trip: TripChoice
  setTrip: (trip: TripChoice) => void
  editAddress: () => void
}) {
  const ride = view.active
  const { destination, other } = trip
  return (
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
          <TripDetails ride={ride} />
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
          <button className={s.location} onClick={editAddress}>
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
              onClick={() => setTrip({ destination: 'Main Gate', other: false })}
            >
              Main Gate
            </button>
            <button
              className={other ? s.selected : ''}
              onClick={() => setTrip({ destination: '', other: true })}
            >
              <Plus size={16} /> Iba pa
            </button>
          </div>
          {other && (
            <input
              className={s.input}
              value={destination}
              onChange={(e) => setTrip({ destination: e.target.value, other })}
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
  )
}
