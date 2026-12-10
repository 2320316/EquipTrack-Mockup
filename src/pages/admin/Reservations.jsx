import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { store } from '../../lib/store/index.js'
import { useLive } from '../../lib/useLive.js'
import { today, fmtRange } from '../../lib/dates.js'
import { isOverdue } from '../../lib/rules.js'
import StatusBadge from '../../components/StatusBadge.jsx'
import { ErrorBanner, LoadingNotice } from '../../components/PageState.jsx'

export default function Reservations() {
  const { data: res, error: resErr, reload: reloadRes } = useLive(() => store.listReservations(), [])
  const { data: tx, error: txErr, reload: reloadTx } = useLive(() => store.listTransactions(100), [])
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('active')
  const now = today()

  const queue = useMemo(() => {
    if (!res) return []
    const term = q.trim().toLowerCase()
    return res.filter((r) => {
      const active = r.status === 'reserved' || r.status === 'borrowed'
      if (statusFilter === 'active' && !active) return false
      if (statusFilter === 'overdue' && !isOverdue(r, now)) return false
      if (statusFilter === 'reserved' && r.status !== 'reserved') return false
      if (statusFilter === 'borrowed' && r.status !== 'borrowed') return false
      if (term && !`${r.item?.name ?? ''} ${r.user?.name ?? ''} ${r.item?.qr_code ?? ''}`.toLowerCase().includes(term)) {
        return false
      }
      return true
    })
  }, [res, q, statusFilter, now])

  const loadErr = resErr || txErr
  if (loadErr) return <ErrorBanner error={loadErr} onRetry={() => { reloadRes(); reloadTx() }} />
  if (!res || !tx) return <LoadingNotice label="Loading reservations…" />

  return (
    <div className="space-y-8">
      <div>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-bold text-ink">Reservations queue ({queue.length})</h2>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search item or student"
                aria-label="Search reservations"
                className="field !w-52 !pl-9"
              />
            </div>
            <select
              aria-label="Filter reservation status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="field !w-auto"
            >
              <option value="active">Active (Reserved &amp; Borrowed)</option>
              <option value="overdue">Overdue only</option>
              <option value="reserved">Reserved only</option>
              <option value="borrowed">Borrowed only</option>
              <option value="all">All statuses</option>
            </select>
          </div>
        </div>

        <div className="table-wrapper rounded-lg border border-line" tabIndex={0} role="region" aria-label="Reservations queue">
          <table className="responsive-table">
            <thead className="text-muted">
              <tr>
                <th className="p-3">Item</th>
                <th className="p-3">Student</th>
                <th className="p-3">Dates</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {queue.length === 0 && (
                <tr>
                  <td colSpan="4" className="p-6 text-center text-muted">No matching reservations.</td>
                </tr>
              )}
              {queue.map((r) => (
                <tr key={r.id} className="border-t border-line bg-white">
                  <td className="cell-primary p-3 font-bold text-ink">{r.item?.name}</td>
                  <td className="p-3" data-label="Student">{r.user?.name}</td>
                  <td className="tabular p-3" data-label="Dates">{fmtRange(r.start_date, r.end_date)}</td>
                  <td className="p-3" data-label="Status"><StatusBadge status={isOverdue(r, now) ? 'overdue' : r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-lg font-bold text-ink">Transaction log</h2>
        <div className="table-wrapper rounded-lg border border-line" tabIndex={0} role="region" aria-label="Transaction log">
          <table className="responsive-table">
            <thead className="text-muted">
              <tr>
                <th className="p-3">When</th>
                <th className="p-3">Type</th>
                <th className="p-3">Item</th>
                <th className="p-3">Student</th>
                <th className="p-3">Note</th>
              </tr>
            </thead>
            <tbody>
              {tx.length === 0 && (
                <tr>
                  <td colSpan="5" className="p-6 text-center text-muted">No transactions yet.</td>
                </tr>
              )}
              {tx.map((t) => (
                <tr key={t.id} className="border-t border-line bg-white">
                  <td className="tabular whitespace-nowrap p-3" data-label="When">
                    {new Date(t.created_at).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })}
                  </td>
                  <td className="p-3 font-bold capitalize text-ink" data-label="Type">{t.type}</td>
                  <td className="cell-primary p-3" data-label="Item">{t.item?.name}</td>
                  <td className="p-3" data-label="Student">{t.user?.name}</td>
                  <td className="p-3 text-muted" data-label="Note">{t.note ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
