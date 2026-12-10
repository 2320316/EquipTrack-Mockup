import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Calendar, CheckCircle2, Clock, MapPin } from 'lucide-react'
import { store } from '../lib/store/index.js'
import { useLive } from '../lib/useLive.js'
import { useAuth } from '../lib/auth.jsx'
import { addDays, fmt, fmtRange, overlaps, rentalDays, today } from '../lib/dates.js'
import { hasConflict, validateDates } from '../lib/rules.js'
import { getAvailabilitySummary, getKitChecklist, getLabLogistics, nextFreeDate } from '../data/campus.js'
import StatusBadge from '../components/StatusBadge.jsx'
import { peso } from '../components/ItemCard.jsx'
import { ErrorBanner, LoadingNotice } from '../components/PageState.jsx'

const DURATION_PRESETS = [
  ['1 day', 1],
  ['2 days', 2],
  ['3 days', 3],
  ['1 week', 7],
]

export default function ItemPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()

  const now = today()
  const paramStart = searchParams.get('start')
  const paramEnd = searchParams.get('end')

  const { data: item, error: itemError, reload: reloadItem } = useLive(() => store.getItem(id), [id])
  const { data: bookings, error: bookingsError, reload: reloadBookings } = useLive(() => store.listBookings(id), [id])

  const [start, setStart] = useState(() => (paramStart && paramStart >= now ? paramStart : now))
  const [end, setEnd] = useState(() => (paramEnd && paramEnd >= (paramStart || now) ? paramEnd : (paramStart && paramStart >= now ? paramStart : now)))
  const [userEditedDates, setUserEditedDates] = useState(() => Boolean(paramStart || paramEnd))
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  // Default to the earliest unbooked date unless the user already picked dates or came from date filter
  useEffect(() => {
    if (!bookings || userEditedDates) return
    const firstFree = nextFreeDate(bookings, now, addDays, overlaps)
    setStart(firstFree)
    setEnd(firstFree)
  }, [bookings, userEditedDates, now])

  const upcomingDays = useMemo(() => {
    if (!bookings) return []
    return Array.from({ length: 14 }, (_, idx) => {
      const d = addDays(now, idx)
      const booked = hasConflict(bookings, d, d, now)
      return { date: d, label: idx === 0 ? 'Today' : fmt(d), booked }
    })
  }, [bookings, now])

  if (itemError || bookingsError) {
    return (
      <section className="pt-5">
        <Link to="/" className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-semibold text-muted hover:text-brand-dark">
          <ArrowLeft size={16} aria-hidden="true" /> All equipment
        </Link>
        <ErrorBanner
          error={itemError || bookingsError}
          onRetry={() => { reloadItem(); reloadBookings() }}
        />
      </section>
    )
  }

  if (item === undefined) return <LoadingNotice label="Loading equipment details…" />
  if (item === null) {
    return (
      <section className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-2xl font-bold">Item not found</h1>
        <p className="mt-2 text-sm text-muted">This equipment record may have been removed or the link is incorrect.</p>
        <Link to="/" className="btn btn-primary mt-5">Back to equipment</Link>
      </section>
    )
  }

  const dateError = validateDates(start, end, now)
  const conflict = !dateError && bookings ? hasConflict(bookings, start, end, now) : false
  const valid = !dateError && !conflict
  const days = !dateError ? rentalDays(start, end) : 0
  const total = !dateError ? days * item.price_per_day : 0
  const retired = item.status === 'retired'
  const surrendered = item.status === 'surrendered'
  const unavailable = retired || surrendered

  const logistics = getLabLogistics(item.org)
  const kit = getKitChecklist(item)
  const availability = getAvailabilitySummary(item, bookings ?? [], now, addDays, overlaps, fmt)
  const suggestedFree = bookings ? nextFreeDate(bookings, now, addDays, overlaps) : now

  function applyDuration(numDays) {
    setUserEditedDates(true)
    const base = start >= now ? start : suggestedFree
    setStart(base)
    setEnd(addDays(base, numDays - 1))
    setMsg(null)
  }

  function jumpToFreeDate() {
    setUserEditedDates(true)
    setStart(suggestedFree)
    setEnd(suggestedFree)
    setMsg(null)
  }

  async function reserve() {
    if (!user) {
      return nav('/login', { state: { from: `${loc.pathname}?start=${start}&end=${end}` } })
    }
    if (!valid) return
    setBusy(true)
    setMsg(null)
    try {
      await store.createReservation({ item_id: item.id, user_id: user.id, start_date: start, end_date: end })
      setMsg({
        ok: true,
        text: `Reserved for ${fmtRange(start, end)}. Bring your student ID to ${logistics.room} and scan ${item.qr_code} at pickup.`,
      })
    } catch (e) {
      setMsg({ ok: false, text: e.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="pt-5">
      <Link to="/" className="inline-flex min-h-[38px] items-center gap-1.5 rounded text-sm font-semibold text-muted hover:text-brand-dark">
        <ArrowLeft size={16} aria-hidden="true" /> All equipment
      </Link>

      <div className="mt-3 grid items-start gap-6 md:grid-cols-2">
        <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border border-line bg-surface text-7xl font-bold text-blue/60 md:aspect-square">
          {item.photo ? (
            <img src={item.photo} alt={`${item.name} illustration`} className="h-full w-full object-cover" />
          ) : (
            item.name.slice(0, 2)
          )}
        </div>

        <div className="flex flex-col gap-3 md:row-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={item.status} />
            <span className="text-xs font-semibold text-muted">{item.category}</span>
            <span className="rounded bg-surface px-2 py-0.5 font-mono text-xs font-semibold text-ink">{item.qr_code}</span>
          </div>

          <h1 className="text-2xl font-bold leading-tight text-ink sm:text-3xl">{item.name}</h1>

          <div className="flex flex-wrap items-baseline gap-3">
            <p className="tabular text-3xl font-bold text-brand-dark">
              {peso(item.price_per_day)}
              <span className="text-base font-medium text-muted"> / day</span>
            </p>
            <span className={`text-sm font-semibold ${availability.availableToday ? 'text-emerald-800' : 'text-brand-dark'}`}>
              · {availability.label}
            </span>
          </div>

          {item.description && <p className="text-sm leading-relaxed text-ink">{item.description}</p>}

          <dl className="grid grid-cols-2 gap-2 rounded-lg border border-line bg-white p-3 text-sm">
            <div>
              <dt className="text-xs text-muted">Lab / Organization</dt>
              <dd className="font-semibold text-ink">{item.org}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Condition</dt>
              <dd className="font-semibold text-ink">{item.condition || 'Good'}</dd>
            </div>
          </dl>

          {upcomingDays.length > 0 && (
            <div className="rounded-lg border border-line bg-white p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-bold text-ink">
                  <Calendar size={14} className="text-brand-dark" aria-hidden="true" />
                  <span>Next 14 days</span>
                </p>
                <span className="text-xs text-muted">Green = free · Red = booked</span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {upcomingDays.map((d) => {
                  const selected = !dateError && overlaps(start, end, d.date, d.date)
                  return (
                    <button
                      key={d.date}
                      type="button"
                      disabled={d.booked || unavailable}
                      onClick={() => {
                        setUserEditedDates(true)
                        setStart(d.date)
                        setEnd(d.date)
                        setMsg(null)
                      }}
                      title={`${d.label}: ${d.booked ? 'Booked' : 'Free'}`}
                      className={`tabular rounded border px-1 py-1.5 text-center text-[11px] font-semibold transition ${
                        d.booked
                          ? 'cursor-not-allowed border-red-200 bg-red-50 text-red-800 line-through'
                          : selected
                            ? 'border-brand-dark bg-brand text-ink'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:border-brand-dark'
                      }`}
                    >
                      {d.label}
                    </button>
                  )
                })}
              </div>
              {bookings?.length > 0 && (
                <p className="mt-2 text-xs text-muted">
                  Active bookings: {bookings.map((b) => fmtRange(b.start_date, b.end_date)).join(', ')}
                </p>
              )}
            </div>
          )}

          <div className="rounded-lg border border-line bg-surface p-4">
            <div className="mb-3 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold text-muted">Quick length:</span>
              {DURATION_PRESETS.map(([label, count]) => (
                <button
                  key={label}
                  type="button"
                  disabled={unavailable}
                  onClick={() => applyDuration(count)}
                  className="rounded-full border border-line bg-white px-2.5 py-1 text-xs font-semibold text-ink hover:border-brand-dark"
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="text-sm">
                <span className="mb-1 block font-semibold text-ink">Pickup date</span>
                <input
                  type="date"
                  min={now}
                  value={start}
                  disabled={unavailable}
                  onChange={(e) => {
                    setUserEditedDates(true)
                    setStart(e.target.value)
                    if (e.target.value > end) setEnd(e.target.value)
                    setMsg(null)
                  }}
                  className="field"
                />
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-semibold text-ink">Return date</span>
                <input
                  type="date"
                  min={start >= now ? start : now}
                  value={end}
                  disabled={unavailable}
                  onChange={(e) => {
                    setUserEditedDates(true)
                    setEnd(e.target.value)
                    setMsg(null)
                  }}
                  className="field"
                />
              </label>
            </div>

            {dateError && (
              <p role="alert" className="mt-3 text-sm font-medium text-red-700">{dateError}</p>
            )}

            {conflict && (
              <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">
                <span>Those dates overlap an existing booking.</span>
                <button type="button" onClick={jumpToFreeDate} className="btn btn-ghost !py-1 text-xs">
                  Jump to {fmt(suggestedFree)}
                </button>
              </div>
            )}

            {!dateError && !conflict && (
              <p className="mt-3 text-sm text-ink">
                Total: <strong className="tabular text-base">{peso(total)}</strong> for {days} {days === 1 ? 'day' : 'days'}.{' '}
                <span className="text-muted">Settle at {logistics.room} on pickup — no card needed online.</span>
              </p>
            )}

            <button
              type="button"
              onClick={reserve}
              disabled={busy || unavailable || !valid}
              className="btn btn-primary mt-3 w-full"
            >
              {retired
                ? 'Item retired'
                : surrendered
                  ? 'Pending lab inspection'
                  : busy
                    ? 'Reserving…'
                    : user
                      ? `Reserve for ${peso(total)}`
                      : 'Sign in to reserve'}
            </button>

            {msg && (
              <div
                role={msg.ok ? 'status' : 'alert'}
                className={`mt-3 rounded-md border p-3 text-sm ${
                  msg.ok
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                    : 'border-red-300 bg-red-50 text-red-900'
                }`}
              >
                <p>{msg.text}</p>
                {msg.ok && (
                  <div className="mt-2 flex flex-wrap gap-3">
                    <Link to="/rentals" className="font-bold text-emerald-900 underline">View my rentals</Link>
                    <Link to={`/scan?code=${encodeURIComponent(item.qr_code)}`} className="font-bold text-emerald-900 underline">
                      Open pickup scanner
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-line bg-surface p-4 text-sm">
          <h2 className="font-bold text-ink">Pickup &amp; kit checklist</h2>
          <ul className="mt-2.5 space-y-2 text-muted">
            <li className="flex items-start gap-2">
              <MapPin size={16} className="mt-0.5 shrink-0 text-brand-dark" aria-hidden="true" />
              <span><strong className="text-ink">{item.org}</strong> — {logistics.room}</span>
            </li>
            <li className="flex items-start gap-2">
              <Clock size={16} className="mt-0.5 shrink-0 text-brand-dark" aria-hidden="true" />
              <span>{logistics.hours}. {logistics.note}</span>
            </li>
          </ul>
          {kit.length > 0 && (
            <div className="mt-3 border-t border-line pt-3">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">Included to check at counter</p>
              <ul className="mt-1.5 space-y-1 text-xs text-ink">
                {kit.map((part) => (
                  <li key={part} className="flex items-center gap-1.5">
                    <CheckCircle2 size={14} className="shrink-0 text-emerald-700" aria-hidden="true" />
                    <span>{part}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
