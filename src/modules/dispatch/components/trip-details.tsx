import { MapPin, Navigation } from 'lucide-react'
import type { Ride } from '../dispatch.contract'
import { addressText } from '../dispatch.labels'
import s from './screens.module.css'

export function TripDetails({ ride, showResident }: { ride: Ride; showResident?: boolean }) {
  return (
    <div className={s.trip}>
      <div className={s.tripLine}>
        <MapPin size={18} />
        <div>
          <small>Sakayan</small>
          <strong>{addressText(ride.address)}</strong>
          {showResident && (
            <span>
              {ride.residentName}
              {ride.address.landmark && ` · ${ride.address.landmark}`}
            </span>
          )}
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
  )
}
