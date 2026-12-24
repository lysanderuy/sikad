import { useEffect, useRef } from 'react'
import { Check, X } from 'lucide-react'
import type { Address } from '../dispatch.contract'
import s from './screens.module.css'

export function AddressDialog({
  address,
  setAddress,
  busy,
  save,
  close,
}: {
  address: Address
  setAddress: (address: Address) => void
  busy: boolean
  save: () => void
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog className={s.modal} ref={dialog} onCancel={() => close()} aria-labelledby="address-title">
      <div className={s.modalHeading}>
        <h2 id="address-title">Edit sakayan</h2>
        <button className={s.iconButton} onClick={() => close()} aria-label="Close">
          <X size={20} />
        </button>
      </div>
      <div className={s.formGrid}>
        {(['block', 'lot', 'phase', 'landmark'] as const).map((key) => (
          <label key={key} className={key === 'landmark' ? s.full : ''}>
            {key === 'landmark'
              ? 'Landmark (optional)'
              : key === 'phase'
                ? 'Phase (optional)'
                : key === 'block'
                  ? 'Block'
                  : 'Lot'}
            <input
              className={s.input}
              value={address[key]}
              onChange={(e) => setAddress({ ...address, [key]: e.target.value })}
              maxLength={key === 'landmark' ? 140 : 64}
            />
          </label>
        ))}
      </div>
      <button
        className={s.primary}
        disabled={busy || !address.block.trim() || !address.lot.trim()}
        onClick={() => save()}
      >
        Save sakayan <Check size={19} />
      </button>
    </dialog>
  )
}
