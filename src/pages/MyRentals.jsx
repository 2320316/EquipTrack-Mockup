import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, MapPin, QrCode } from 'lucide-react'
import { store } from '../lib/store/index.js'
import { useLive } from '../lib/useLive.js'
import { useAuth } from '../lib/auth.jsx'
import { today, fmtRange, rentalDays } from '../lib/dates.js'
import { dueLabel, isOverdue } from '../lib/rules.js'
import { getLabLogistics } from '../data/campus.js'
import StatusBadge from '../components/StatusBadge.jsx'
import { peso } from '../components/ItemCard.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { ErrorBanner, LoadingNotice } from '../components/PageState.jsx'

const TABS = [
  ['reserved', 'Reserved'],
  ['borrowed', 'Borrowed'],
  ['checkin', 'Awaiting check-in'],
  ['history', 'History'],
]

export default function MyRentals() {
  const { user } = useAuth()
  const { data, error, reload } = useLive(() => store.listReservations({ user_id: user.id }), [user.id])
  const [tab, setTab] = useState('reserved')
  const [err, setErr] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelling, setCancelling] = useState(false)
  const tabRefs = useRef([])
  const now = today()

  const groups = useMemo(() => {
    const g = { reserved: [], borrowed: [], checkin: [], history: [] }
    for (const r of data ?? []) {
      if (r.status === 'reserved') g.reserved.push(r)
      else if (r.status === 'borrowed') g.borrowed.push(r)
      else if (r.status === 'surrendered') g.checkin.push(r)
      else if (r.status === 'returned' || r.status === 'cancelled') g.history.push(r)
    }
    // Surface overdue rentals first inside Borrowed so urgent returns are never missed
    g.borrowed.sort((a, b) => Number(isOverdue(b, now)) - Number(isOverdue(a, now)) || a.end_date.localeCompare(b.end_date))
    return g
  }, [data, now])

  const overdueCount = useMemo(() => groups.borrowed.filter((r) => isOverdue(r, now)).length, [groups.borrowed, now])

  async function confirmCancel() {
    if (!cancelTarget) return
    setCancelling(true)
    setErr(null)
    try {
      await store.cancelReservation(cancelTarget.id)
      setCancelTarget(null)
    } catch (e) {
      setErr(e.message)
    } finally {
      setCancelling(false)
    }
  }

  function handleTabKeyDown(e, index) {
    let nextIndex = null
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length
    else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length
    else if (e.key === 'Home') nextIndex = 0
    else if (e.key === 'End') nextIndex = TABS.length - 1
    if (nextIndex !== null) {
      e.preventDefault()
      setTab(TABS[nextIndex][0])
      tabRefs.current[nextIndex]?.focus()
    }
  }

  const rows = groups[tab]

  return (
    <section className="pt-6">
      <h1 className="text-2xl font-bold text-ink">My rentals</h1>
      <div className="rule my-3" />

      {overdueCount > 0 && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} className="shrink-0 text-red-700" aria-hidden="true" />
            <span>
              You have <strong>{overdueCount}</strong> overdue {overdueCount === 1 ? 'item' : 'items'}. Return it to the lab counter soon so other students can book it.
            </span>
          </div>
          {tab !== 'borrowed' && (
            <button type="button" className="btn btn-danger !py-1.5" onClick={() => setTab('borrowed')}>
              View overdue
            </button>
          )}
        </div>
      )}

      <div role="tablist" aria-label="Rental status categories" className="eqt-tablist">
        {TABS.map(([k, label], idx) => (
          <button
            key={k}
            ref={(el) => { tabRefs.current[idx] = el }}
            type="button"
            role="tab"
            id={`tab-${k}`}
            aria-selected={tab === k}
            tabIndex={tab === k ? 0 : -1}
            onClick={() => setTab(k)}
            onKeyDown={(e) => handleTabKeyDown(e, idx)}
            className="eqt-tab"
          >
            <span>{label}</span>
            <span className="tabular rounded-full bg-surface px-2 py-0.5 text-xs font-bold text-ink">
              {groups[k].length}
            </span>
          </button>
        ))}
      </div>

      <ErrorBanner error={error || err} onRetry={error ? reload : undefined} />

      <div
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        tabIndex={rows.length === 0 ? 0 : undefined}
        className="mt-4"
      >
        {!data && !error && <LoadingNotice label="Loading your rentals…" />}

        {data && rows.length === 0 && (
          <div className="rounded-lg border border-line bg-surface p-8 text-center">
            <p className="font-semibold text-ink">
              {tab === 'reserved' && 'No upcoming reservations.'}
              {tab === 'borrowed' && 'You are not holding any lab tools right now.'}
              {tab === 'checkin' && 'No tools waiting for lab inspection.'}
              {tab === 'history' && 'No past returns or cancellations yet.'}
            </p>
            <Link to="/" className="btn btn-primary mt-4">Browse equipment</Link>
          </div>
        )}

        <ul className="space-y-3">
          {rows.map((r) => {
            const overdue = isOverdue(r, now)
            const due = dueLabel(r, now)
            const logistics = getLabLogistics(r.item?.org)
            const qr = r.item?.qr_code
            const days = rentalDays(r.start_date, r.end_date)
            const total = r.item ? days * r.item.price_per_day : 0

            return (
              <li
                key={r.id}
                className={`rounded-lg border p-4 ${
                  overdue
                    ? 'border-red-300 bg-red-50/70'
                    : 'border-line bg-surface'
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/item/${r.item_id}`}
                        className="font-bold text-ink hover:text-brand-dark hover:underline"
                      >
                        {r.item?.name ?? r.item_id}
                      </Link>
                      {qr && (
                        <span className="rounded bg-white px-2 py-0.5 font-mono text-xs font-semibold text-ink border border-line">
                          {qr}
                        </span>
                      )}
                      <StatusBadge status={overdue ? 'overdue' : r.status} />
                    </div>

                    <p className="tabular text-sm text-muted">
                      {fmtRange(r.start_date, r.end_date)} ({days} {days === 1 ? 'day' : 'days'}) · {peso(total)}
                      {due && (
                        <span className={`ml-2 font-bold ${due.tone === 'late' ? 'text-red-700' : due.tone === 'soon' ? 'text-brand-dark' : 'text-ink'}`}>
                          · {due.text}
                        </span>
                      )}
                    </p>

                    <p className="flex items-center gap-1.5 text-xs text-muted">
                      <MapPin size={13} className="shrink-0 text-brand-dark" aria-hidden="true" />
                      <span>{r.item?.org ? `${r.item.org} — ${logistics.room}` : logistics.room}</span>
                    </p>

                    {r.status === 'surrendered' && (
                      <p className="text-xs font-medium text-amber-900">
                        Dropped off early — waiting for a lab admin to inspect and mark it available.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {r.status === 'reserved' && (
                      <>
                        <Link
                          to={qr ? `/scan?code=${encodeURIComponent(qr)}` : '/scan'}
                          className="btn btn-primary"
                        >
                          <QrCode size={16} aria-hidden="true" /> Pick up
                        </Link>
                        <button
                          type="button"
                          onClick={() => setCancelTarget(r)}
                          className="btn btn-ghost"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                    {r.status === 'borrowed' && (
                      <Link
                        to={qr ? `/scan?code=${encodeURIComponent(qr)}` : '/scan'}
                        className="btn btn-primary"
                      >
                        <QrCode size={16} aria-hidden="true" /> Return / Report issue
                      </Link>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={`Cancel reservation for ${cancelTarget?.item?.name ?? 'this item'}?`}
        description={
          cancelTarget
            ? `This frees your ${fmtRange(cancelTarget.start_date, cancelTarget.end_date)} dates so another student can book the tool.`
            : ''
        }
        confirmLabel="Cancel reservation"
        cancelLabel="Keep reservation"
        tone="danger"
        busy={cancelling}
        onConfirm={confirmCancel}
        onClose={() => !cancelling && setCancelTarget(null)}
      />
    </section>
  )
}
