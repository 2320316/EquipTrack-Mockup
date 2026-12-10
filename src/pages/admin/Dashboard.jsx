import { useState } from 'react'
import { Mail } from 'lucide-react'
import { store, usingSupabase } from '../../lib/store/index.js'
import { useLive } from '../../lib/useLive.js'
import { today, fmt } from '../../lib/dates.js'
import { isOverdue, dueLabel, dueTomorrow } from '../../lib/rules.js'
import { sendReminders } from '../../lib/reminders.js'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import { ErrorBanner, LoadingNotice } from '../../components/PageState.jsx'

function Stat({ label, value, tone }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      <p className={`tabular text-3xl font-bold ${tone ?? 'text-ink'}`}>{value}</p>
      <p className="text-sm text-muted">{label}</p>
    </div>
  )
}

export default function Dashboard() {
  const { data: items, error: itemsErr, reload: reloadItems } = useLive(() => store.listItems(), [])
  const { data: res, error: resErr, reload: reloadRes } = useLive(() => store.listReservations(), [])
  const { data: tx, error: txErr, reload: reloadTx } = useLive(() => store.listTransactions(8), [])
  const [sent, setSent] = useState(null)
  const [err, setErr] = useState(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetting, setResetting] = useState(false)
  const now = today()

  const loadErr = itemsErr || resErr || txErr
  if (loadErr) {
    return (
      <ErrorBanner
        error={loadErr}
        onRetry={() => { reloadItems(); reloadRes(); reloadTx() }}
      />
    )
  }
  if (!items || !res) return <LoadingNotice label="Loading dashboard…" />

  const live = items.filter((i) => i.status !== 'retired')
  const count = (s) => live.filter((i) => i.status === s).length
  const overdue = res.filter((r) => isOverdue(r, now))
  const checkin = live.filter((i) => i.status === 'surrendered')

  async function handleReset() {
    setResetting(true)
    try {
      await store.reset()
      setResetOpen(false)
    } catch (e) {
      setErr(e.message)
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Available" value={count('available')} tone="text-emerald-800" />
        <Stat label="Reserved" value={count('reserved')} tone="text-blue" />
        <Stat label="Out on loan" value={count('borrowed')} tone="text-brand-dark" />
        <Stat label="Overdue" value={overdue.length} tone="text-red-700" />
        <Stat label="Awaiting check-in" value={checkin.length} />
      </div>

      <ErrorBanner error={err} />

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h2 className="mb-2 text-lg font-bold text-ink">Overdue returns</h2>
          {overdue.length === 0 ? (
            <p className="rounded-lg border border-line bg-surface p-4 text-sm text-muted">Nothing overdue right now.</p>
          ) : (
            <ul className="space-y-2">
              {overdue.map((r) => {
                const due = dueLabel(r, now)
                return (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-950">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{r.item?.name}</p>
                      <p className="text-xs text-red-900">
                        {r.user?.name}{r.user?.email ? ` (${r.user.email})` : ''} · due {fmt(r.end_date)}
                        {due ? ` (${due.text})` : ''}
                      </p>
                    </div>
                    {r.user?.email && (
                      <a
                        href={`mailto:${r.user.email}?subject=${encodeURIComponent(`EquipTrack reminder: please return ${r.item?.name}`)}`}
                        className="btn btn-ghost !py-1.5 text-xs"
                      >
                        <Mail size={14} aria-hidden="true" /> Email student
                      </a>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div>
          <h2 className="mb-2 text-lg font-bold text-ink">Awaiting check-in (returned early)</h2>
          {checkin.length === 0 ? (
            <p className="rounded-lg border border-line bg-surface p-4 text-sm text-muted">No tools waiting for inspection.</p>
          ) : (
            <ul className="space-y-2">
              {checkin.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface p-3 text-sm">
                  <span className="min-w-0 flex-1">
                    <strong className="text-ink">{i.name}</strong>{' '}
                    <span className="font-mono text-xs text-muted">{i.qr_code}</span>
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary !py-1.5"
                    onClick={() => {
                      setErr(null)
                      store.markAvailable(i.id).catch((e) => setErr(e.message))
                    }}
                  >
                    Mark available
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-lg font-bold text-ink">Recent activity</h2>
        {!tx?.length ? (
          <p className="text-sm text-muted">No activity yet.</p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line text-sm">
            {tx.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5">
                <span className="w-24 font-bold capitalize text-ink">{t.type}</span>
                <span className="min-w-0 flex-1 text-ink">
                  {t.item?.name} · {t.user?.name}
                  {t.note ? ` · “${t.note}”` : ''}
                </span>
                <span className="tabular text-xs text-muted">
                  {new Date(t.created_at).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-lg border border-line bg-surface p-4">
        <h2 className="text-base font-bold text-ink">Due-date reminders</h2>
        <p className="mb-3 mt-1 text-sm text-muted">
          {dueTomorrow(res, now).length} borrowed item(s) are due tomorrow. In production this runs daily; here you can trigger it by hand.
        </p>
        <button type="button" className="btn btn-primary" onClick={async () => setSent(await sendReminders(res, now))}>
          Run reminder job
        </button>
        {sent && (sent.length === 0 ? (
          <p role="status" className="mt-3 text-sm text-ink">No reminders needed today.</p>
        ) : (
          <ul role="status" className="mt-3 list-disc pl-5 text-sm text-ink">
            {sent.map((s) => <li key={s.id}>Email to {s.to}: “{s.subject}”</li>)}
          </ul>
        ))}
      </div>

      {!usingSupabase && (
        <div>
          <button type="button" className="btn btn-ghost text-xs" onClick={() => setResetOpen(true)}>
            Reset demo data
          </button>
        </div>
      )}

      <ConfirmDialog
        open={resetOpen}
        title="Reset demo data?"
        description="This restores the default 20 campus items and sample reservations in this browser."
        confirmLabel="Reset demo data"
        cancelLabel="Cancel"
        tone="danger"
        busy={resetting}
        onConfirm={handleReset}
        onClose={() => !resetting && setResetOpen(false)}
      />
    </div>
  )
}
