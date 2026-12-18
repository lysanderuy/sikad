import { z } from 'zod'
export type Role = 'homeowner' | 'driver' | 'admin'
export type Address = { block: string; lot: string; phase: string; landmark: string }
export type Identity = { id: string; name: string; email: string }
export type Profile = Identity & {
  role: Role
  approved: boolean
  suspended?: boolean
  address: Address
  vehicle: string
}
export type Driver = {
  id: string
  name: string
  vehicle: string
  status: 'available' | 'on trip' | 'offline' | 'offered' | 'on pickup'
  position: number | null
}
export type Stage = 'waiting' | 'offered' | 'accepted' | 'arrived' | 'riding' | 'completed' | 'cancelled'
export type Ride = {
  id: string
  residentId: string
  residentName: string
  address: Address
  destination: string
  stage: Stage
  driverId: string | null
  driverName: string | null
  vehicle: string | null
  createdAt: number
  updatedAt: number
  expiresAt: number | null
  position: number | null
}
export type View = {
  me: Profile
  drivers: Driver[]
  active: Ride | null
  history: Pick<Ride, 'id' | 'stage' | 'createdAt' | 'residentName' | 'driverName' | 'destination'>[]
  walkIn: boolean
  online: boolean
  users: Profile[]
  rides: Ride[]
  serverTime: number
}
const field = z.string().trim().min(1).max(64)
const id = z.string().min(1).max(128)
const address = z.object({
  block: field,
  lot: field,
  phase: z.string().trim().max(64),
  landmark: z.string().trim().max(140),
})
export const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('address'), address }),
  z.object({ type: z.literal('request'), destination: field }),
  z.object({ type: z.literal('online'), value: z.boolean() }),
  z.object({ type: z.literal('walkIn'), value: z.boolean() }),
  z.object({
    type: z.literal('ride'),
    id,
    step: z.enum(['accept', 'decline', 'cancel', 'arrive', 'start', 'complete', 'recover']),
  }),
  z.object({ type: z.literal('approve'), id, value: z.boolean() }),
  z.object({ type: z.literal('heartbeat') }),
])
export type Action = z.infer<typeof actionSchema>
export type Enrollment = { role: Role; vehicle: string; address: Address; approved: boolean }
export interface ApiProps {
  view: View
  act: (action: Action) => Promise<boolean>
  busy: boolean
  connected: boolean
  signOut: () => void
  notifications: 'unsupported' | 'off' | 'on' | 'denied'
  toggleNotifications: () => void
}
export type SceneState = 'terminal' | 'waiting' | 'driving' | 'arrived' | 'riding' | 'empty'
