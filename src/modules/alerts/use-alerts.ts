import { useCallback, useEffect, useRef, useState } from 'react'
import { alertStatus, turnOff, turnOn, type AlertStatus } from './alerts.browser'
import { chime, enableAudio } from './alerts.chime'

export type { AlertStatus }

export function useAudioUnlock() {
  useEffect(() => {
    window.addEventListener('pointerdown', enableAudio)
    window.addEventListener('keydown', enableAudio)
    return () => {
      window.removeEventListener('pointerdown', enableAudio)
      window.removeEventListener('keydown', enableAudio)
    }
  }, [])
}
export function useChime(event: string, audible: boolean) {
  const last = useRef('')
  useEffect(() => {
    if (event !== last.current && audible) chime()
    last.current = event
  }, [event, audible])
}
export function useAlerts(onError: (message: string) => void) {
  const [notifications, setNotifications] = useState<AlertStatus>('unsupported')
  const refreshAlerts = useCallback(
    () =>
      alertStatus()
        .then(setNotifications)
        .catch(() => setNotifications('unsupported')),
    [],
  )
  useEffect(() => {
    void refreshAlerts()
  }, [refreshAlerts])
  async function toggleNotifications() {
    try {
      if (notifications === 'on') await turnOff()
      else await turnOn()
      setNotifications(await alertStatus())
    } catch {
      onError('Could not update alerts.')
    }
  }
  return { notifications, toggleNotifications, disableAlerts: turnOff, refreshAlerts }
}
