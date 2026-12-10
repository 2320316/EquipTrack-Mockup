import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { store } from '../../lib/store/index.js'
import { useLive } from '../../lib/useLive.js'
import QrImage from '../../components/QrImage.jsx'
import { ErrorBanner, LoadingNotice } from '../../components/PageState.jsx'

export default function Labels() {
  const { data: items, error, reload } = useLive(() => store.listItems(), [])
  const [picked, setPicked] = useState(null)
  const [orgFilter, setOrgFilter] = useState('All')
  const [q, setQ] = useState('')

  const list = useMemo(() => (items ?? []).filter((i) => i.status !== 'retired'), [items])
  const orgs = useMemo(() => [...new Set(list.map((i) => i.org))].sort((a, b) => a.localeCompare(b)), [list])

  const visibleChips = useMemo(() => {
    const term = q.trim().toLowerCase()
    return list.filter((i) => {
      if (orgFilter !== 'All' && i.org !== orgFilter) return false
      if (term && !`${i.name} ${i.qr_code} ${i.org}`.toLowerCase().includes(term)) return false
      return true
    })
  }, [list, orgFilter, q])

  if (error) return <ErrorBanner error={error} onRetry={reload} />
  if (!items) return <LoadingNotice label="Loading QR labels…" />

  const sel = picked ?? new Set(list.map((i) => i.id))
  const toggle = (id) => {
    const n = new Set(sel)
    n.has(id) ? n.delete(id) : n.add(id)
    setPicked(n)
  }
  const chosen = list.filter((i) => sel.has(i.id))

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
        <button type="button" className="btn btn-primary" onClick={() => window.print()} disabled={!chosen.length}>
          Print {chosen.length} label{chosen.length === 1 ? '' : 's'}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            const next = new Set(sel)
            visibleChips.forEach((i) => next.add(i.id))
            setPicked(next)
          }}
        >
          Select visible
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setPicked(new Set())}>Clear all</button>
        <p className="text-sm text-muted">Each label encodes the item code for student pickup &amp; return.</p>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2 print:hidden">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter labels by name or code"
            aria-label="Filter labels"
            className="field !w-56 !pl-9"
          />
        </div>
        <select
          aria-label="Filter labels by lab"
          value={orgFilter}
          onChange={(e) => setOrgFilter(e.target.value)}
          className="field !w-auto"
        >
          <option value="All">All labs &amp; orgs</option>
          {orgs.map((o) => <option key={o}>{o}</option>)}
        </select>
      </div>

      <div className="mb-5 flex flex-wrap gap-2 print:hidden" role="group" aria-label="Select items to print">
        {visibleChips.map((i) => {
          const active = sel.has(i.id)
          return (
            <button
              key={i.id}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(i.id)}
              className={`chip !text-xs ${active ? 'border-brand-dark bg-orange-50 text-ink' : 'border-line bg-white text-muted hover:border-brand-dark hover:text-ink'}`}
            >
              <span>{i.name}</span>
              <span className="font-mono text-[11px]">{i.qr_code}</span>
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 print:grid-cols-3">
        {chosen.map((i) => (
          <figure key={i.id} className="break-inside-avoid rounded-md border border-dashed border-ink/40 p-3 text-center">
            <QrImage value={i.qr_code} size={140} />
            <figcaption className="mt-1 text-sm font-bold leading-tight text-ink">{i.name}</figcaption>
            <p className="font-mono text-xs text-muted">{i.qr_code}</p>
            <p className="text-xs text-muted">{i.org}</p>
          </figure>
        ))}
      </div>
    </div>
  )
}
