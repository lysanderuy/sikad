import { Bell, BellOff, ChevronRight, LogOut } from 'lucide-react'
import { Sprite } from '@/components/shared/art'
import type { AlertStatus } from '@/modules/alerts/use-alerts'
import type { View } from '../dispatch.contract'
import { addressText } from '../dispatch.labels'
import s from './screens.module.css'

export function AccountTab({
  view,
  notifications,
  toggleNotifications,
  signOut,
  editAddress,
}: {
  view: View
  notifications: AlertStatus
  toggleNotifications: () => void
  signOut: () => void
  editAddress: () => void
}) {
  return (
    <section className={s.section}>
      <div className={s.profile}>
        <Sprite kind={view.me.role} seed={view.me.id} size={64} />
        <div>
          <h2>{view.me.name}</h2>
          <p>{view.me.email}</p>
        </div>
      </div>
      <div className={s.accountRow}>
        <span>Account</span>
        <strong>
          {view.me.role} · {view.me.approved ? 'Approved' : view.me.suspended ? 'Suspended' : 'Pending'}
        </strong>
      </div>
      {view.me.role === 'homeowner' && !view.active && view.me.approved && (
        <button className={s.accountRow} onClick={editAddress}>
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
  )
}
