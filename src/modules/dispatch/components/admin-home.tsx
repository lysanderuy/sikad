import { Sprite } from '@/components/shared/art'
import type { ScreenProps } from '../dispatch.types'
import { addressText, stageText } from '../dispatch.labels'
import s from './screens.module.css'

export function AdminHome({ view, busy, connected, act, doRide }: ScreenProps) {
  const pending = view.users.filter((u) => !u.approved && !u.suspended)
  return (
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
      {view.rides.map((r) => (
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
  )
}
