import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { store } from '../../lib/store/index.js'
import { useLive } from '../../lib/useLive.js'
import { CATEGORIES } from '../../data/seed.js'
import StatusBadge from '../../components/StatusBadge.jsx'
import { peso } from '../../components/ItemCard.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import { ErrorBanner, LoadingNotice } from '../../components/PageState.jsx'

const CONDITIONS = ['Very good', 'Good', 'Fair', 'Needs check']
const EMPTY = { name: '', category: CATEGORIES[0], org: '', price_per_day: '', condition: 'Good', description: '' }

function ItemForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState(initial)
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    if (!f.name.trim() || !f.org.trim()) {
      setErr('Name and lab/organization cannot be blank.')
      return
    }
    setBusy(true)
    setErr(null)
    try {
      await onSave({
        ...f,
        name: f.name.trim(),
        org: f.org.trim(),
        description: f.description?.trim() ?? '',
      })
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="mb-6 grid gap-3 rounded-lg border border-line bg-surface p-4 sm:grid-cols-2" onSubmit={submit}>
      <label className="text-sm">
        <span className="mb-1 block font-semibold text-ink">Name</span>
        <input required className="field" value={f.name} onChange={set('name')} placeholder="e.g. Digital Oscilloscope" />
      </label>
      <label className="text-sm">
        <span className="mb-1 block font-semibold text-ink">Owner (lab or organization)</span>
        <input required className="field" value={f.org} onChange={set('org')} placeholder="e.g. ECE Laboratory" />
      </label>
      <label className="text-sm">
        <span className="mb-1 block font-semibold text-ink">Category</span>
        <select className="field" value={f.category} onChange={set('category')}>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="text-sm">
        <span className="mb-1 block font-semibold text-ink">Price per day (₱)</span>
        <input required type="number" min="0" step="1" className="field" value={f.price_per_day} onChange={set('price_per_day')} />
      </label>
      <label className="text-sm">
        <span className="mb-1 block font-semibold text-ink">Condition</span>
        <select className="field" value={CONDITIONS.includes(f.condition) ? f.condition : 'Good'} onChange={set('condition')}>
          {CONDITIONS.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="text-sm sm:col-span-2">
        <span className="mb-1 block font-semibold text-ink">Description &amp; included kit items</span>
        <textarea rows={2} className="field !min-h-[68px]" value={f.description ?? ''} onChange={set('description')} />
      </label>
      {err && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{err}</p>}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <button type="submit" disabled={busy} className="btn btn-primary">{busy ? 'Saving…' : 'Save item'}</button>
        <button type="button" disabled={busy} className="btn btn-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export default function Inventory() {
  const { data: items, error: itemsErr, reload: reloadItems } = useLive(() => store.listItems(), [])
  const { data: res, error: resErr, reload: reloadRes } = useLive(() => store.listReservations(), [])
  const [editing, setEditing] = useState(null)
  const [retireTarget, setRetireTarget] = useState(null)
  const [retiring, setRetiring] = useState(false)
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('active')
  const [err, setErr] = useState(null)

  const filtered = useMemo(() => {
    if (!items) return []
    const term = q.trim().toLowerCase()
    return items.filter((i) => {
      if (statusFilter === 'active' && i.status === 'retired') return false
      if (statusFilter === 'retired' && i.status !== 'retired') return false
      if (term && !`${i.name} ${i.org} ${i.qr_code} ${i.category}`.toLowerCase().includes(term)) return false
      return true
    })
  }, [items, q, statusFilter])

  const loadErr = itemsErr || resErr
  if (loadErr) return <ErrorBanner error={loadErr} onRetry={() => { reloadItems(); reloadRes() }} />
  if (!items || !res) return <LoadingNotice label="Loading inventory…" />

  const holder = (id) => res.find((r) => r.item_id === id && r.status === 'borrowed')?.user?.name ?? '—'
  const futureCount = (id) => res.filter((r) => r.item_id === id && r.status === 'reserved').length

  async function save(f) {
    if (editing === 'new') await store.createItem(f)
    else await store.updateItem(editing.id, f)
    setEditing(null)
  }

  async function confirmRetire() {
    if (!retireTarget) return
    setRetiring(true)
    setErr(null)
    try {
      await store.retireItem(retireTarget.id)
      setRetireTarget(null)
    } catch (e) {
      setErr(e.message)
      setRetireTarget(null)
    } finally {
      setRetiring(false)
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-bold text-ink">{items.filter((i) => i.status !== 'retired').length} active items</h2>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter items or codes"
              aria-label="Filter inventory"
              className="field !w-52 !pl-9"
            />
          </div>
          <select
            aria-label="Filter by inventory state"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="field !w-auto"
          >
            <option value="active">Active only</option>
            <option value="all">All items</option>
            <option value="retired">Retired only</option>
          </select>
          <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>Add item</button>
        </div>
      </div>

      {editing && (
        <ItemForm
          key={editing === 'new' ? 'new' : editing.id}
          initial={editing === 'new' ? EMPTY : editing}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      )}

      <ErrorBanner error={err} />

      <div className="table-wrapper rounded-lg border border-line" tabIndex={0} role="region" aria-label="Inventory table">
        <table className="responsive-table">
          <thead className="text-muted">
            <tr>
              <th className="p-3">Item</th>
              <th className="p-3">Owner</th>
              <th className="p-3">₱/day</th>
              <th className="p-3">Status</th>
              <th className="p-3">Held by</th>
              <th className="p-3 text-right"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan="6" className="p-6 text-center text-muted">No inventory items match.</td>
              </tr>
            )}
            {filtered.map((i) => (
              <tr key={i.id} className={`border-t border-line ${i.status === 'retired' ? 'bg-surface/60' : 'bg-white'}`}>
                <td className="cell-primary p-3">
                  <strong className="text-ink">{i.name}</strong>
                  <br />
                  <span className="font-mono text-xs text-muted">{i.qr_code}</span>
                  <span className="text-xs text-muted"> · {i.category}</span>
                </td>
                <td className="p-3" data-label="Owner">{i.org}</td>
                <td className="tabular p-3" data-label="Rate">{peso(i.price_per_day)}</td>
                <td className="p-3" data-label="Status"><StatusBadge status={i.status} /></td>
                <td className="p-3" data-label="Held by">{holder(i.id)}</td>
                <td className="cell-actions whitespace-nowrap p-3 text-right">
                  {i.status !== 'retired' ? (
                    <div className="inline-flex flex-wrap gap-2">
                      <button type="button" className="btn btn-ghost !py-1.5" onClick={() => setEditing(i)}>Edit</button>
                      <button type="button" className="btn btn-danger !py-1.5" onClick={() => setRetireTarget(i)}>Retire</button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-ghost !py-1.5"
                      onClick={() => {
                        setErr(null)
                        store.markAvailable(i.id).catch((e) => setErr(e.message))
                      }}
                    >
                      Restore
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(retireTarget)}
        title={`Retire ${retireTarget?.name ?? 'this item'}?`}
        description={
          retireTarget && futureCount(retireTarget.id) > 0
            ? `Warning: this item still has ${futureCount(retireTarget.id)} upcoming reservation(s). Retiring hides it from student browsing until restored.`
            : 'Students will no longer see this item in the catalog. You can restore it later from Retired items.'
        }
        confirmLabel="Retire item"
        cancelLabel="Keep active"
        tone="danger"
        busy={retiring}
        onConfirm={confirmRetire}
        onClose={() => !retiring && setRetireTarget(null)}
      />
    </div>
  )
}
