import { useEffect, useId, useRef } from 'react'
import { CalendarCheck, QrCode, ShieldCheck, X } from 'lucide-react'

export default function HowItWorksDialog({ open, onClose }) {
  const ref = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => {
    const dialog = ref.current
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return
    const outside = (e) => {
      const r = dialog.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    let pressedOutside = false
    const onDown = (e) => { pressedOutside = outside(e) }
    const onUp = (e) => { if (pressedOutside && outside(e)) onClose?.(); pressedOutside = false }
    dialog.addEventListener('pointerdown', onDown)
    dialog.addEventListener('pointerup', onUp)
    return () => {
      dialog.removeEventListener('pointerdown', onDown)
      dialog.removeEventListener('pointerup', onUp)
    }
  }, [onClose])

  return (
    <dialog
      ref={ref}
      className="eqt-dialog"
      closedby="any"
      aria-labelledby={titleId}
      onClose={() => onClose?.()}
    >
      <div className="flex items-start justify-between gap-3">
        <h1 id={titleId} className="text-xl font-bold text-ink">How student rentals work</h1>
        <button
          type="button"
          aria-label="Close guide"
          autoFocus
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line text-ink hover:border-brand-dark hover:bg-surface"
          onClick={() => onClose?.()}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <ol className="mt-4 space-y-4 text-sm">
        <li className="flex gap-3">
          <CalendarCheck size={20} className="mt-0.5 shrink-0 text-brand-dark" aria-hidden="true" />
          <div>
            <p className="font-bold text-ink">1. Check free dates &amp; reserve</p>
            <p className="text-muted">Pick your lab dates. Overlapping dates are blocked automatically so nobody double-books the tool you need.</p>
          </div>
        </li>
        <li className="flex gap-3">
          <QrCode size={20} className="mt-0.5 shrink-0 text-brand-dark" aria-hidden="true" />
          <div>
            <p className="font-bold text-ink">2. Pick up at the lab counter</p>
            <p className="text-muted">Bring your student ID to the listed room during lab hours. Scan the item’s QR label (or enter its code) to start your rental.</p>
          </div>
        </li>
        <li className="flex gap-3">
          <ShieldCheck size={20} className="mt-0.5 shrink-0 text-brand-dark" aria-hidden="true" />
          <div>
            <p className="font-bold text-ink">3. Return or report issues anytime</p>
            <p className="text-muted">Scan again when bringing the tool back. Finished early or spotted a broken probe? Choose “End early / Report issue” so the lab inspects it first.</p>
          </div>
        </li>
      </ol>

      <div className="mt-5 flex justify-end">
        <button type="button" className="btn btn-primary" onClick={() => onClose?.()}>Got it</button>
      </div>
    </dialog>
  )
}
