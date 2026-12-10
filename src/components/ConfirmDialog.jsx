import { useEffect, useId, useRef } from 'react'

// Accessible native modal dialog following Modern Web Guidance (showModal, safe autofocus, light-dismiss fallback).
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Keep it',
  tone = 'primary',
  busy = false,
  onConfirm,
  onClose,
}) {
  const ref = useRef(null)
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.returnValue = ''
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  // Graceful light-dismiss fallback when closedby is unsupported (e.g. Safari)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return
    const outside = (e) => {
      const r = dialog.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    let pressedOutside = false
    const onDown = (e) => { pressedOutside = outside(e) }
    const onUp = (e) => {
      if (pressedOutside && outside(e) && !busy) onClose?.()
      pressedOutside = false
    }
    dialog.addEventListener('pointerdown', onDown)
    dialog.addEventListener('pointerup', onUp)
    return () => {
      dialog.removeEventListener('pointerdown', onDown)
      dialog.removeEventListener('pointerup', onUp)
    }
  }, [busy, onClose])

  return (
    <dialog
      ref={ref}
      className="eqt-dialog"
      closedby={busy ? 'none' : 'any'}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        if (busy) e.preventDefault()
      }}
      onClose={() => {
        if (ref.current) ref.current.returnValue = ''
        onClose?.()
      }}
    >
      <h1 id={titleId} className="text-lg font-bold text-ink">{title}</h1>
      {description && <p id={descId} className="mt-2 text-sm text-muted">{description}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          autoFocus
          disabled={busy}
          className="btn btn-ghost"
          onClick={() => onClose?.()}
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          disabled={busy}
          className={`btn ${tone === 'danger' ? 'btn-danger !bg-red-700 !text-white !border-red-700 hover:!bg-red-800' : 'btn-primary'}`}
          onClick={() => onConfirm?.()}
        >
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
