import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, MapPin } from 'lucide-react'
import { store } from '../lib/store/index.js'
import { useAuth } from '../lib/auth.jsx'
import { fmt, fmtRange, today } from '../lib/dates.js'
import { scanMessage } from '../lib/rules.js'
import { getKitChecklist, getLabLogistics } from '../data/campus.js'
import QrScanner from '../components/QrScanner.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'

const REASONS = ['Equipment problem / damaged', 'Project finished early', 'No longer needed', 'Other']

function normalizeCode(raw) {
  const s = String(raw).trim().toUpperCase()
  if (/^\d{1,4}$/.test(s)) return `EQT-${s.padStart(4, '0')}`
  return s
}

export default function Scan() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const prefilledCode = searchParams.get('code')

  const [result, setResult] = useState(null)
  const [done, setDone] = useState(null)
  const [err, setErr] = useState(null)
  const [manual, setManual] = useState(prefilledCode ?? '')
  const [lookingUp, setLookingUp] = useState(false)
  const [surrendering, setSurrendering] = useState(false)
  const [confirmReturnOpen, setConfirmReturnOpen] = useState(false)
  const [reason, setReason] = useState(REASONS[0])
  const [busy, setBusy] = useState(false)

  const idle = !result && !done && !prefilledCode

  const handle = useCallback(async (rawCode) => {
    const normalized = normalizeCode(rawCode)
    if (!normalized) return
    setLookingUp(true)
    setErr(null)
    try {
      setResult(await store.resolveScan(normalized, user.id))
    } catch (e) {
      setErr(e.message)
    } finally {
      setLookingUp(false)
    }
  }, [user.id])

  useEffect(() => {
    if (prefilledCode) {
      setManual(prefilledCode)
      void handle(prefilledCode)
    }
  }, [prefilledCode, handle])

  function again() {
    setResult(null)
    setDone(null)
    setErr(null)
    setSurrendering(false)
    setConfirmReturnOpen(false)
    setManual('')
    if (prefilledCode) setSearchParams({}, { replace: true })
  }

  async function run(fn, successText) {
    setBusy(true)
    setErr(null)
    try {
      await fn()
      setDone(successText)
      setResult(null)
      setConfirmReturnOpen(false)
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy(false)
    }
  }

  const code = result?.item?.qr_code
  const logistics = result?.item ? getLabLogistics(result.item.org) : null
  const kit = result?.item ? getKitChecklist(result.item) : []
  const now = today()

  return (
    <section className="mx-auto max-w-md pt-6">
      <h1 className="text-2xl font-bold text-ink">Scan or enter code</h1>
      <div className="rule my-3" />
      <p className="mb-4 text-sm text-muted">
        Scan the QR sticker on the tool—or type its code (like <span className="font-mono font-semibold text-ink">EQT-0004</span> or <span className="font-mono font-semibold text-ink">4</span>)—to pick up or return your rental.
      </p>

      <QrScanner active={idle} onScan={handle} />

      {!result && !done && (
        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (manual.trim()) void handle(manual)
          }}
        >
          <input
            className="field"
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            placeholder="Item code, e.g. EQT-0004 or 4"
            aria-label="Item code"
          />
          <button type="submit" disabled={lookingUp || !manual.trim()} className="btn btn-ghost shrink-0">
            {lookingUp ? 'Checking…' : 'Look up'}
          </button>
        </form>
      )}

      {err && <p role="alert" className="mt-3 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900">{err}</p>}

      {done && (
        <div role="status" className="mt-4 rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-emerald-950">
          <div className="flex items-start gap-2">
            <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />
            <p className="font-bold">{done}</p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/rentals" className="btn btn-primary">View my rentals</Link>
            <Link to="/" className="btn btn-ghost">Browse equipment</Link>
            <button type="button" className="btn btn-ghost" onClick={again}>Scan another item</button>
          </div>
        </div>
      )}

      {result && (
        <div className="mt-4 rounded-lg border border-line bg-surface p-4">
          {result.item && (
            <div className="border-b border-line pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-lg font-bold text-ink">{result.item.name}</p>
                <span className="rounded border border-line bg-white px-2 py-0.5 font-mono text-xs font-semibold text-ink">{code}</span>
              </div>
              {logistics && (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                  <MapPin size={13} className="shrink-0 text-brand-dark" aria-hidden="true" />
                  <span>{result.item.org} — {logistics.room}</span>
                </p>
              )}
            </div>
          )}

          {result.mode === 'pickup' && (
            <div className="mt-3 space-y-3">
              <p className="text-sm text-ink">
                Reserved for <strong className="tabular">{fmtRange(result.reservation.start_date, result.reservation.end_date)}</strong>.
              </p>
              {result.reservation.start_date > now && (
                <p className="rounded-md border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950">
                  Scheduled pickup starts {fmt(result.reservation.start_date)}. Confirming now begins your loan today.
                </p>
              )}
              {kit.length > 0 && (
                <div className="rounded-md border border-line bg-white p-3 text-xs">
                  <p className="font-bold text-ink">Check before leaving the counter:</p>
                  <ul className="mt-1 list-disc pl-4 text-muted">
                    {kit.map((part) => <li key={part}>{part}</li>)}
                  </ul>
                </div>
              )}
              <button
                type="button"
                className="btn btn-primary w-full"
                disabled={busy}
                onClick={() => run(() => store.checkout(code, user.id), `Picked up ${result.item.name}. Return it by ${fmt(result.reservation.end_date)}.`)}
              >
                {busy ? 'Confirming…' : 'Confirm pickup'}
              </button>
            </div>
          )}

          {result.mode === 'return' && !surrendering && (
            <div className="mt-3 space-y-3">
              <p className="text-sm text-ink">
                Checked out to you. Due <strong className="tabular">{fmt(result.reservation.end_date)}</strong>.
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={() => setConfirmReturnOpen(true)}
                >
                  Return tool
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() => setSurrendering(true)}
                >
                  End early / Report issue
                </button>
              </div>
              <p className="text-xs text-muted">
                Returning in working order? Choose <strong>Return tool</strong>. Stopping early or spotted damage? Choose <strong>End early / Report issue</strong> so a lab admin inspects it.
              </p>
            </div>
          )}

          {result.mode === 'return' && surrendering && (
            <div className="mt-3 space-y-3">
              <label className="block text-sm">
                <span className="mb-1 block font-semibold text-ink">Reason for ending early or reporting an issue</span>
                <select className="field" value={reason} onChange={(e) => setReason(e.target.value)}>
                  {REASONS.map((r) => <option key={r}>{r}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() => setSurrendering(false)}
                >
                  Back
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={() => run(() => store.surrender(code, user.id, reason), 'Drop-off recorded. A lab admin will inspect the item.')}
                >
                  {busy ? 'Submitting…' : 'Submit drop-off'}
                </button>
              </div>
            </div>
          )}

          {!['pickup', 'return'].includes(result.mode) && (
            <div role="alert" className="mt-3 space-y-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
              <div className="flex items-start gap-2">
                <AlertTriangle size={18} className="mt-0.5 shrink-0 text-brand-dark" aria-hidden="true" />
                <p>{scanMessage(result)}</p>
              </div>
              {result.item && ['no_reservation', 'held_by_other'].includes(result.mode) && (
                <Link to={`/item/${result.item.id}`} className="btn btn-primary w-full">
                  {result.mode === 'no_reservation' ? 'Reserve this item' : 'Check upcoming free dates'}
                </Link>
              )}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1">
            <button type="button" className="text-sm font-semibold text-brand-dark underline" onClick={again}>
              Scan a different item
            </button>
            <Link to="/rentals" className="text-sm font-semibold text-muted hover:text-ink">
              My rentals
            </Link>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmReturnOpen}
        title={`Confirm return of ${result?.item?.name ?? 'this tool'}?`}
        description={
          kit.length
            ? `Make sure all parts are back in the case (${kit.join(', ')}) before leaving it at ${logistics?.room}.`
            : 'Make sure the tool and accessories are back at the lab counter.'
        }
        confirmLabel="Complete return"
        cancelLabel="Go back"
        busy={busy}
        onConfirm={() => run(() => store.returnItem(code, user.id), `Returned ${result?.item?.name}. Thank you!`)}
        onClose={() => !busy && setConfirmReturnOpen(false)}
      />
    </section>
  )
}
