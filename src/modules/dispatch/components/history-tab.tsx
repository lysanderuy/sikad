import type { View } from '../dispatch.contract'
import { rideDate, stageText } from '../dispatch.labels'
import s from './screens.module.css'

export function HistoryTab({ view }: { view: View }) {
  return (
    <section className={s.section}>
      {view.history.length === 0 && <p>Wala pang biyahe dito.</p>}
      {[...view.history].reverse().map((r) => (
        <div className={s.historyRow} key={r.id}>
          <div>
            <strong>{r.destination}</strong>
            <small>
              {rideDate(r.createdAt)} ·{' '}
              {view.me.role !== 'homeowner' ? r.residentName : r.driverName || 'Walang driver'}
            </small>
          </div>
          <span>{stageText[r.stage]}</span>
        </div>
      ))}
    </section>
  )
}
