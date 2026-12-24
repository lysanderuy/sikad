import type { Address, Stage } from './dispatch.contract'

export const addressText = (a: Address) =>
  [`Block ${a.block}`, `Lot ${a.lot}`, a.phase && `Phase ${a.phase}`].filter(Boolean).join(', ')
export const stageText: Record<Stage, string> = {
  waiting: 'Naghihintay ng driver',
  offered: 'Tinatawag ang driver',
  accepted: 'Paparating na',
  arrived: 'Nandito na',
  riding: 'Nasa biyahe',
  completed: 'Tapos na',
  cancelled: 'Kinansela',
}
export const rideDate = (n: number) =>
  new Date(n).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
