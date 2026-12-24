import { Sprite } from '@/components/shared/art'
import type { Driver } from '../dispatch.contract'
import s from './screens.module.css'

export function QueueTab({ drivers }: { drivers: Driver[] }) {
  return (
    <section className={s.section}>
      {[...drivers]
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
      {!drivers.length && <p>Wala pang driver.</p>}
    </section>
  )
}
