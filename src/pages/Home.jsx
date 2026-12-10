import { useMemo, useState } from 'react'
import { Calendar, Search, X } from 'lucide-react'
import { store, usingSupabase } from '../lib/store/index.js'
import { useLive } from '../lib/useLive.js'
import { CATEGORIES } from '../data/seed.js'
import { getAvailabilitySummary } from '../data/campus.js'
import { addDays, fmt, overlaps, today } from '../lib/dates.js'
import { hasConflict } from '../lib/rules.js'
import ItemCard from '../components/ItemCard.jsx'
import { ErrorBanner, LoadingNotice } from '../components/PageState.jsx'

export default function Home() {
  const now = today()
  const { data: catalog, error, reload } = useLive(async () => {
    const items = await store.listItems()
    const liveItems = items.filter((i) => i.status !== 'retired')
    const pairs = await Promise.all(
      liveItems.map((i) => store.listBookings(i.id).then((b) => [i.id, b]).catch(() => [i.id, []]))
    )
    return { items: liveItems, bookingsByItem: Object.fromEntries(pairs) }
  }, [])

  const [q, setQ] = useState('')
  const [category, setCategory] = useState('All')
  const [orgFilter, setOrgFilter] = useState('All')
  const [freeTodayOnly, setFreeTodayOnly] = useState(false)
  const [useDateRange, setUseDateRange] = useState(false)
  const [needStart, setNeedStart] = useState(now)
  const [needEnd, setNeedEnd] = useState(now)
  const [sortBy, setSortBy] = useState('name')

  const orgs = useMemo(() => {
    if (!catalog) return []
    return [...new Set(catalog.items.map((i) => i.org))].sort((a, b) => a.localeCompare(b))
  }, [catalog])

  const validDateRange = useDateRange && needStart >= now && needEnd >= needStart

  const enriched = useMemo(() => {
    if (!catalog) return []
    const term = q.trim().toLowerCase()
    const list = catalog.items.map((item) => {
      const bookings = catalog.bookingsByItem[item.id] ?? []
      const availability = getAvailabilitySummary(item, bookings, now, addDays, overlaps, fmt)
      const freeForPickedDates = validDateRange
        ? item.status !== 'surrendered' && !hasConflict(bookings, needStart, needEnd, now)
        : availability.availableToday
      return { item, availability, freeForPickedDates }
    })

    const filtered = list.filter(({ item, freeForPickedDates }) => {
      if (category !== 'All' && item.category !== category) return false
      if (orgFilter !== 'All' && item.org !== orgFilter) return false
      if ((freeTodayOnly || validDateRange) && !freeForPickedDates) return false
      if (term && !`${item.name} ${item.org} ${item.category} ${item.qr_code} ${item.description ?? ''}`.toLowerCase().includes(term)) {
        return false
      }
      return true
    })

    if (sortBy === 'price-asc') {
      filtered.sort((a, b) => a.item.price_per_day - b.item.price_per_day || a.item.name.localeCompare(b.item.name))
    } else if (sortBy === 'free-first') {
      filtered.sort((a, b) => Number(b.availability.availableToday) - Number(a.availability.availableToday) || a.item.name.localeCompare(b.item.name))
    } else {
      filtered.sort((a, b) => a.item.name.localeCompare(b.item.name))
    }
    return filtered
  }, [catalog, q, category, orgFilter, freeTodayOnly, validDateRange, needStart, needEnd, sortBy, now])

  const hasFilters = Boolean(q.trim() || category !== 'All' || orgFilter !== 'All' || freeTodayOnly || useDateRange)
  const searchSuffix = validDateRange ? `?start=${needStart}&end=${needEnd}` : ''

  function clearFilters() {
    setQ('')
    setCategory('All')
    setOrgFilter('All')
    setFreeTodayOnly(false)
    setUseDateRange(false)
    setNeedStart(now)
    setNeedEnd(now)
  }

  return (
    <section className="pt-5">
      <div className="mb-5 rounded-xl border border-line bg-surface px-5 py-5 sm:px-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Borrow campus lab gear by the day.
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Check real-time availability across university labs and orgs, reserve your dates, and scan the QR tag at pickup.
            </p>
          </div>
          {!usingSupabase && (
            <span className="rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-muted">
              Demo catalog · saved locally
            </span>
          )}
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <div className="relative">
            <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search tools, labs, or code"
              aria-label="Search equipment"
              className="field !pl-10"
            />
          </div>

          <button
            type="button"
            aria-pressed={freeTodayOnly}
            onClick={() => { setFreeTodayOnly((v) => !v); if (!freeTodayOnly) setUseDateRange(false) }}
            className={`chip ${freeTodayOnly ? 'border-brand-dark bg-brand text-ink' : 'border-line bg-white text-ink hover:border-brand-dark'}`}
          >
            Free today
          </button>

          <button
            type="button"
            aria-pressed={useDateRange}
            onClick={() => { setUseDateRange((v) => !v); if (!useDateRange) setFreeTodayOnly(false) }}
            className={`chip ${useDateRange ? 'border-brand-dark bg-orange-50 text-brand-dark' : 'border-line bg-white text-ink hover:border-brand-dark'}`}
          >
            <Calendar size={15} aria-hidden="true" />
            <span>Needed dates</span>
          </button>
        </div>

        {useDateRange && (
          <div className="mt-3 flex flex-wrap items-end gap-3 rounded-lg border border-line bg-white p-3">
            <label className="text-xs font-semibold text-muted">
              <span className="mb-1 block">Pickup date</span>
              <input
                type="date"
                min={now}
                value={needStart}
                onChange={(e) => {
                  const val = e.target.value
                  setNeedStart(val)
                  if (val > needEnd) setNeedEnd(val)
                }}
                className="field !w-auto"
              />
            </label>
            <label className="text-xs font-semibold text-muted">
              <span className="mb-1 block">Return date</span>
              <input
                type="date"
                min={needStart >= now ? needStart : now}
                value={needEnd}
                onChange={(e) => setNeedEnd(e.target.value)}
                className="field !w-auto"
              />
            </label>
            <p className="pb-2 text-xs text-muted">
              {validDateRange
                ? `Showing items free ${fmt(needStart)}${needEnd !== needStart ? ` – ${fmt(needEnd)}` : ''}. Selected dates carry into each item.`
                : 'Pick a valid pickup and return date from today onward.'}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Category filter">
          {['All', ...CATEGORIES].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={`chip ${category === c ? 'border-brand-dark bg-brand text-ink' : 'border-line bg-white text-ink hover:border-brand-dark'}`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="grid w-full grid-cols-2 gap-2 sm:ml-auto sm:flex sm:w-auto sm:items-center">
          <select
            aria-label="Filter by lab or organization"
            value={orgFilter}
            onChange={(e) => setOrgFilter(e.target.value)}
            className="field text-sm sm:!w-auto"
          >
            <option value="All">All labs &amp; orgs</option>
            {orgs.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>

          <select
            aria-label="Sort equipment"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="field text-sm sm:!w-auto"
          >
            <option value="name">Sort: A–Z</option>
            <option value="free-first">Sort: Free today first</option>
            <option value="price-asc">Sort: Lowest ₱/day</option>
          </select>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-ink">Lab &amp; studio equipment</h2>
        <div className="flex items-center gap-3">
          {catalog && (
            <p aria-live="polite" className="tabular text-sm text-muted">
              {enriched.length} {enriched.length === 1 ? 'tool' : 'tools'} shown
            </p>
          )}
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex min-h-[36px] items-center gap-1 rounded px-2 text-xs font-bold text-brand-dark hover:bg-surface"
            >
              <X size={14} aria-hidden="true" /> Clear filters
            </button>
          )}
        </div>
      </div>

      <ErrorBanner error={error} onRetry={reload} />
      {!catalog && !error && <LoadingNotice label="Loading equipment catalog…" />}

      {catalog && enriched.length === 0 && (
        <div className="mt-6 rounded-lg border border-line bg-surface p-8 text-center">
          <p className="font-bold text-ink">No equipment matches those filters.</p>
          <p className="mt-1 text-sm text-muted">Try widening your dates, switching labs, or clearing the search.</p>
          <button type="button" onClick={clearFilters} className="btn btn-primary mt-4">Show all equipment</button>
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {enriched.map(({ item, availability }) => (
          <ItemCard key={item.id} item={item} availability={availability} searchSuffix={searchSuffix} />
        ))}
      </div>
    </section>
  )
}
