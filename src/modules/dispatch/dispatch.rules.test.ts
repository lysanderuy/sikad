import { describe, expect, it } from 'vitest'
import { leaveShift, apply, enroll, events, initial, nextAlarm, tick, view } from './dispatch.rules'
const address = { block: '1', lot: '2', phase: 'A', landmark: 'Gate' }
function setup() {
  const s = initial()
  for (const [id, role] of [
    ['r', 'homeowner'],
    ['r2', 'homeowner'],
    ['d', 'driver'],
    ['d2', 'driver'],
    ['a', 'admin'],
  ] as const)
    enroll(s, { id, name: id, email: id }, { role, approved: true, address, vehicle: id })
  return s
}
describe('dispatch', () => {
  it('offers in FIFO order and excludes drivers after timeout', () => {
    const s = setup()
    apply(s, 'd', { type: 'online', value: true }, 0)
    apply(s, 'd2', { type: 'online', value: true }, 1)
    apply(s, 'r', { type: 'request', destination: 'market' }, 2)
    expect(view(s, 'r', 2).active?.driverId).toBe('d')
    expect(nextAlarm(s, 2)).toBe(30002)
    tick(s, 30002)
    expect(view(s, 'r', 30002).active?.driverId).toBe('d2')
    tick(s, 60002)
    expect(view(s, 'r', 60002).active?.stage).toBe('waiting')
  })
  it('enforces ownership and lifecycle without double booking', () => {
    const s = setup()
    apply(s, 'd', { type: 'online', value: true }, 0)
    apply(s, 'r', { type: 'request', destination: 'market' }, 1)
    const id = view(s, 'r', 1).active!.id
    expect(() => apply(s, 'r2', { type: 'ride', id, step: 'cancel' }, 2)).toThrow()
    expect(() => apply(s, 'r', { type: 'request', destination: 'other' }, 2)).toThrow()
    for (const step of ['accept', 'arrive', 'start', 'complete'] as const)
      apply(s, 'd', { type: 'ride', id, step }, 3)
    expect(view(s, 'r', 3).history[0].stage).toBe('completed')
  })
  it('isolates suspended users and expires stale presence', () => {
    const s = setup()
    apply(s, 'd', { type: 'online', value: true }, 0)
    tick(s, 90000)
    expect(view(s, 'd', 90000).online).toBe(false)
    apply(s, 'a', { type: 'approve', id: 'r', value: false }, 90001)
    expect(view(s, 'r', 90001)).toMatchObject({
      me: { approved: false, suspended: true },
      drivers: [],
      users: [],
      rides: [],
      active: null,
      history: [],
    })
    expect(() => apply(s, 'r', { type: 'request', destination: 'x' }, 90001)).toThrow()
  })
})

describe('changes of availability', () => {
  it('revokes pre-trip access and drops personal data from history', () => {
    for (const stage of ['waiting', 'offered', 'accepted']) {
      const s = setup()
      apply(s, 'r', { type: 'request', destination: 'gate' }, 0)
      if (stage !== 'waiting') apply(s, 'd', { type: 'online', value: true }, 1)
      const id = view(s, 'r', 1).active!.id
      if (stage === 'accepted') apply(s, 'd', { type: 'ride', id, step: 'accept' }, 2)
      apply(s, 'a', { type: 'approve', id: 'r', value: false }, 3)
      apply(s, 'd', { type: 'online', value: true }, 4)
      expect(view(s, 'd', 4).active).toBeNull()
      expect(view(s, 'd', 4).history.every((r) => !('address' in r))).toBe(true)
      expect(() => apply(s, 'd', { type: 'ride', id, step: 'accept' }, 4)).toThrow()
    }
  })
  it('reoffers to a returning driver after a missed offer without spinning', () => {
    const s = setup()
    apply(s, 'd', { type: 'online', value: true }, 0)
    apply(s, 'r', { type: 'request', destination: 'gate' }, 1)
    tick(s, 30001)
    expect(view(s, 'd', 30001).online).toBe(false)
    expect(nextAlarm(s, 30001)).toBeNull()
    apply(s, 'd', { type: 'online', value: true }, 40000)
    expect(view(s, 'd', 40000).active?.stage).toBe('offered')
  })
  it('holds a walk-in out of rotation and preserves passenger order', () => {
    const s = setup()
    apply(s, 'd', { type: 'online', value: true }, 0)
    apply(s, 'd', { type: 'walkIn', value: true }, 1)
    for (const id of ['r', 'r2']) apply(s, id, { type: 'request', destination: 'gate' }, 2)
    expect(view(s, 'r2', 2).active?.position).toBe(2)
    expect(() => apply(s, 'r', { type: 'address', address }, 3)).toThrow()
    apply(s, 'd', { type: 'walkIn', value: false }, 4)
    expect(view(s, 'd', 4).active?.residentId).toBe('r')
    expect(view(s, 'd2', 4).active).toBeNull()
    const id = view(s, 'r', 4).active!.id
    expect(() => apply(s, 'r2', { type: 'ride', id, step: 'recover' }, 5)).toThrow()
    apply(s, 'a', { type: 'ride', id, step: 'recover' }, 6)
    expect(view(s, 'd', 6).active?.residentId).toBe('r2')
  })
})

it('returns to the first driver after a fresh shift during another offer and releases on logout', () => {
  const s = setup()
  for (const id of ['d', 'd2']) apply(s, id, { type: 'online', value: true }, 0)
  apply(s, 'r', { type: 'request', destination: 'Main Gate' }, 1)
  tick(s, 30001)
  const id = view(s, 'd2', 30001).active!.id
  apply(s, 'd', { type: 'online', value: true }, 30002)
  apply(s, 'd2', { type: 'ride', id, step: 'decline' }, 30003)
  expect(view(s, 'd', 30003).active?.stage).toBe('offered')
  leaveShift(s, 'd', 30004)
  expect(view(s, 'd', 30004).online).toBe(false)
  expect(view(s, 'r', 30004).active?.stage).toBe('waiting')
})
it('marks only offers, acceptance, arrival and cancellation as urgent alerts', () => {
  const s = setup()
  const alerts = (run: () => void) => {
    const before = structuredClone(s)
    run()
    return events(before, s).map(({ userId, urgent }) => [userId, urgent])
  }
  apply(s, 'd', { type: 'online', value: true }, 0)
  expect(alerts(() => apply(s, 'r', { type: 'request', destination: 'market' }, 1))).toEqual([['d', true]])
  const id = view(s, 'r', 1).active!.id
  const step = (step: 'accept' | 'arrive' | 'start' | 'complete') =>
    alerts(() => apply(s, 'd', { type: 'ride', id, step }, 2))
  expect(step('accept')).toEqual([['r', true]])
  expect(step('arrive')).toEqual([['r', true]])
  expect(step('start')).toEqual([['r', false]])
  expect(step('complete')).toEqual([['r', false]])
  apply(s, 'r2', { type: 'request', destination: 'market' }, 3)
  const next = view(s, 'r2', 3).active!.id
  apply(s, 'd', { type: 'ride', id: next, step: 'accept' }, 4)
  expect(alerts(() => apply(s, 'r2', { type: 'ride', id: next, step: 'cancel' }, 5))).toEqual([
    ['r2', true],
    ['d', true],
  ])
})
