import type { Action, View } from './dispatch.contract'

export type RideStep = Extract<Action, { type: 'ride' }>['step']
export type TripChoice = { destination: string; other: boolean }
export type ScreenProps = {
  view: View
  busy: boolean
  connected: boolean
  act: (action: Action) => Promise<boolean>
  doRide: (step: RideStep, id?: string) => void
}
