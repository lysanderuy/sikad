import type { Action, Enrollment, Identity, Profile, Ride, View, Driver } from './dispatch.contract'

type Presence = { online: boolean; walkIn: boolean; heartbeat: number; queuedAt: number }
type Entry = { ride: Ride; skipped: string[] }
export type State = {
  users: Profile[]
  presence: Record<string, Presence>
  rides: Entry[]
  sequence: number
}
export const initial = (): State => ({ users: [], presence: {}, rides: [], sequence: 0 })
const active = (r: Ride) => !['completed', 'cancelled'].includes(r.stage)
const ownRide = (s: State, id: string) =>
  s.rides.find((e) => active(e.ride) && (e.ride.residentId === id || e.ride.driverId === id))
const approved = (s: State, id: string) => s.users.find((u) => u.id === id && u.approved)
const fail = (message: string): never => {
  throw new Error(message)
}
const queue = (s: State, id: string) => {
  s.presence[id].queuedAt = ++s.sequence
}
const release = (s: State, e: Entry, now: number) => {
  const id = e.ride.driverId
  if (id) {
    e.skipped.push(id)
    if (s.presence[id]) queue(s, id)
  }
  Object.assign(e.ride, {
    stage: 'waiting',
    driverId: null,
    driverName: null,
    vehicle: null,
    expiresAt: null,
    updatedAt: now,
  })
}
const match = (s: State, now: number) => {
  for (const e of s.rides
    .filter((x) => x.ride.stage === 'waiting' && approved(s, x.ride.residentId))
    .sort((a, b) => a.ride.createdAt - b.ride.createdAt)) {
    const driver = s.users
      .filter(
        (u) =>
          u.role === 'driver' &&
          u.approved &&
          s.presence[u.id]?.online &&
          !s.presence[u.id].walkIn &&
          now - s.presence[u.id].heartbeat < 90000 &&
          !ownRide(s, u.id) &&
          !e.skipped.includes(u.id),
      )
      .sort((a, b) => s.presence[a.id].queuedAt - s.presence[b.id].queuedAt)[0]
    if (driver)
      Object.assign(e.ride, {
        stage: 'offered',
        driverId: driver.id,
        driverName: driver.name,
        vehicle: driver.vehicle,
        expiresAt: now + 30000,
        updatedAt: now,
      })
  }
}
export function enroll(s: State, user: Identity, data: Enrollment): void {
  if (s.users.some((u) => u.id === user.id)) fail('User already enrolled')
  s.users.push({ ...user, ...data, address: { ...data.address } })
  s.presence[user.id] = { online: false, walkIn: false, heartbeat: 0, queuedAt: ++s.sequence }
}
export function tick(s: State, now: number): void {
  for (const u of s.users) {
    const p = s.presence[u.id]
    if (p?.online && now - p.heartbeat >= 90000) {
      p.online = false
      p.walkIn = false
    }
  }
  for (const e of s.rides)
    if (
      e.ride.stage === 'offered' &&
      (e.ride.expiresAt! <= now ||
        !s.presence[e.ride.driverId!]?.online ||
        !approved(s, e.ride.driverId!))
    ) {
      if (e.ride.expiresAt! <= now) s.presence[e.ride.driverId!].online = false
      release(s, e, now)
    }
  match(s, now)
}
export function apply(s: State, userId: string, action: Action, now: number): void {
  const user = approved(s, userId) ?? fail('Account is not approved')
  const p = s.presence[userId]
  if (action.type === 'heartbeat') {
    if (user.role === 'driver' && p.online) p.heartbeat = now
  } else if (action.type === 'address') {
    if (user.role !== 'homeowner') fail('Only homeowners can update an address')
    if (ownRide(s, userId)) fail('Finish your ride before changing the pickup.')
    user.address = { ...action.address }
  } else if (action.type === 'request') {
    if (user.role !== 'homeowner') fail('Only homeowners can request a ride')
    if (ownRide(s, userId)) fail('You already have an active ride')
    s.rides.push({
      skipped: [],
      ride: {
        id: String(++s.sequence),
        residentId: user.id,
        residentName: user.name,
        address: { ...user.address },
        destination: action.destination,
        stage: 'waiting',
        driverId: null,
        driverName: null,
        vehicle: null,
        createdAt: now,
        updatedAt: now,
        expiresAt: null,
        position: null,
      },
    })
  } else if (action.type === 'online' || action.type === 'walkIn') {
    if (user.role !== 'driver') fail('Only drivers can change availability')
    if (action.type === 'online') {
      if (!action.value && ownRide(s, userId) && ownRide(s, userId)!.ride.stage !== 'offered')
        fail('Finish the active ride first')
      if (action.value && !p.online) {
        queue(s, userId)
        for (const entry of s.rides)
          if (active(entry.ride)) entry.skipped = entry.skipped.filter((id) => id !== userId)
      }
      p.online = action.value
      p.heartbeat = now
      if (!action.value) {
        p.walkIn = false
        const e = ownRide(s, userId)
        if (e?.ride.stage === 'offered') release(s, e, now)
      }
    } else {
      if (action.value && (!p.online || ownRide(s, userId))) fail('Driver is not available')
      if (p.walkIn && !action.value) queue(s, userId)
      p.walkIn = action.value
      p.heartbeat = now
    }
  } else if (action.type === 'approve') {
    if (user.role !== 'admin') fail('Only admins can manage approval')
    const target = s.users.find((u) => u.id === action.id) ?? fail('User not found')
    if (target.id === userId) fail('Cannot change your own approval')
    if (target.role === 'admin') fail('Admin access cannot be changed.')
    const current = ownRide(s, target.id)
    if (!action.value && current?.ride.stage === 'riding')
      fail('Finish or recover the trip before suspending the account.')
    if (!action.value && current && (target.role === 'homeowner' || current.ride.stage !== 'offered')) {
      const r = current.ride
      r.stage = 'cancelled'
      r.updatedAt = now
      r.expiresAt = null
      if (r.driverId) queue(s, r.driverId)
    }
    if (
      action.value &&
      target.role === 'driver' &&
      s.users.some(
        (u) =>
          u.id !== target.id &&
          u.approved &&
          u.role === 'driver' &&
          u.vehicle.toLowerCase() === target.vehicle.toLowerCase(),
      )
    )
      fail('Trisikad number already in use.')
    target.approved = action.value
    target.suspended = !action.value
    if (!action.value && target.role === 'driver') {
      const e = ownRide(s, target.id)
      s.presence[target.id].online = false
      s.presence[target.id].walkIn = false
      if (e?.ride.stage === 'offered') release(s, e, now)
    }
  } else {
    const e = s.rides.find((x) => x.ride.id === action.id) ?? fail('Ride not found')
    const r = e.ride
    if (action.step === 'recover') {
      if (user.role !== 'admin' || !active(r)) fail('Cannot recover this ride')
      r.stage = 'cancelled'
      r.expiresAt = null
      if (r.driverId && s.presence[r.driverId]) queue(s, r.driverId)
    } else if (action.step === 'cancel') {
      if (
        user.role !== 'homeowner' ||
        r.residentId !== userId ||
        !['waiting', 'offered', 'accepted', 'arrived'].includes(r.stage)
      )
        fail('Cannot cancel this ride')
      r.stage = 'cancelled'
      r.expiresAt = null
      if (r.driverId && s.presence[r.driverId]) queue(s, r.driverId)
    } else {
      if (!approved(s, r.residentId)) fail('Request no longer available')
      if (user.role !== 'driver' || r.driverId !== userId) fail('Ride is not assigned to you')
      if (action.step === 'decline' && r.stage === 'offered') release(s, e, now)
      else if (action.step === 'accept' && r.stage === 'offered' && r.expiresAt! > now) {
        r.stage = 'accepted'
        r.expiresAt = null
      } else if (action.step === 'arrive' && r.stage === 'accepted') r.stage = 'arrived'
      else if (action.step === 'start' && r.stage === 'arrived') r.stage = 'riding'
      else if (action.step === 'complete' && r.stage === 'riding') {
        r.stage = 'completed'
        queue(s, userId)
      } else fail('Invalid ride transition')
    }
    r.updatedAt = now
  }
  match(s, now)
}
export function leaveShift(s: State, userId: string, now: number) {
  const user = approved(s, userId)
  if (user?.role !== 'driver') return
  const presence = s.presence[userId]
  presence.online = false
  presence.walkIn = false
  const entry = ownRide(s, userId)
  if (entry?.ride.stage === 'offered') release(s, entry, now)
  match(s, now)
}
export function view(s: State, userId: string, now: number): View {
  const me = s.users.find((u) => u.id === userId) ?? fail('User not found')
  const base: View = {
    me: { ...me, address: { ...me.address } },
    drivers: [],
    active: null,
    history: [],
    walkIn: false,
    online: false,
    users: [],
    rides: [],
    serverTime: now,
  }
  if (!me.approved) return base
  const visible = s.rides.filter(
    (e) => me.role === 'admin' || e.ride.residentId === userId || e.ride.driverId === userId,
  )
  const waiting = s.rides
    .filter((e) => e.ride.stage === 'waiting')
    .sort((a, b) => a.ride.createdAt - b.ride.createdAt)
  const copy = (r: Ride): Ride => ({
    ...r,
    address: { ...r.address },
    position: r.stage === 'waiting' ? waiting.findIndex((e) => e.ride.id === r.id) + 1 : null,
  })
  base.active =
    me.role === 'admin'
      ? null
      : visible.find((e) => active(e.ride))
        ? copy(visible.find((e) => active(e.ride))!.ride)
        : null
  base.history = visible
    .filter((e) => !active(e.ride))
    .map(({ ride: { id, stage, createdAt, residentName, driverName, destination } }) => ({
      id,
      stage,
      createdAt,
      residentName,
      driverName,
      destination,
    }))
  base.online = !!s.presence[userId]?.online
  base.walkIn = !!s.presence[userId]?.walkIn
  if (me.role === 'admin') {
    base.users = s.users.map((u) => ({ ...u, address: { ...u.address } }))
    base.rides = s.rides.filter((e) => active(e.ride)).map((e) => copy(e.ride))
  }
  const available = s.users
    .filter(
      (u) =>
        u.role === 'driver' &&
        u.approved &&
        s.presence[u.id]?.online &&
        !s.presence[u.id].walkIn &&
        !ownRide(s, u.id),
    )
    .sort((a, b) => s.presence[a.id].queuedAt - s.presence[b.id].queuedAt)
  base.drivers = s.users
    .filter((u) => u.role === 'driver' && u.approved)
    .map((u) => {
      const ride = ownRide(s, u.id)?.ride
      const p = s.presence[u.id]
      const status: Driver['status'] = !p?.online
        ? 'offline'
        : p.walkIn || ride?.stage === 'riding'
          ? 'on trip'
          : ride?.stage === 'offered'
            ? 'offered'
            : ride
              ? 'on pickup'
              : 'available'
      return {
        id: u.id,
        name: u.name,
        vehicle: u.vehicle,
        status,
        position: status === 'available' ? available.findIndex((x) => x.id === u.id) + 1 : null,
      }
    })
  return base
}
export function nextAlarm(s: State, now: number): number | null {
  const times = [
    ...s.rides
      .filter((e) => e.ride.stage === 'offered' && e.ride.expiresAt !== null)
      .map((e) => e.ride.expiresAt!),
    ...Object.values(s.presence)
      .filter((p) => p.online)
      .map((p) => p.heartbeat + 90000),
  ]
  return times.length ? Math.max(now, Math.min(...times)) : null
}
type RideAlert = { userId: string; title: string; body: string; urgent: boolean }
export function events(before: State, after: State): RideAlert[] {
  const out: RideAlert[] = []
  for (const e of after.rides) {
    const previous = before.rides.find((x) => x.ride.id === e.ride.id)?.ride
    const r = e.ride
    if (
      r.stage === 'offered' &&
      (previous?.stage !== 'offered' || previous.driverId !== r.driverId) &&
      r.driverId
    )
      out.push({
        userId: r.driverId,
        title: 'May pasundo',
        body: 'Buksan ang Sikad para tumanggap.',
        urgent: true,
      })
    if (
      approved(after, r.residentId) &&
      previous &&
      previous.stage !== r.stage &&
      ['accepted', 'arrived', 'riding', 'completed', 'cancelled'].includes(r.stage)
    )
      out.push({
        userId: r.residentId,
        title: 'Sikad',
        body: (
          {
            accepted: 'Paparating na ang driver.',
            arrived: 'Nandito na ang driver.',
            riding: 'Nasa biyahe ka na.',
            completed: 'Tapos na ang biyahe.',
            cancelled: 'Kinansela ang pasundo.',
          } as Record<string, string>
        )[r.stage],
        urgent: ['accepted', 'arrived', 'cancelled'].includes(r.stage),
      })
    if (
      r.stage === 'cancelled' &&
      previous &&
      previous.stage !== 'cancelled' &&
      r.driverId &&
      approved(after, r.driverId)
    )
      out.push({ userId: r.driverId, title: 'Sikad', body: 'Kinansela ang pasundo.', urgent: true })
  }
  return out
}
