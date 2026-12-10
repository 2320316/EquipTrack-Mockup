import { Link } from 'react-router-dom'
import StatusBadge from './StatusBadge.jsx'

export const peso = (n) => `₱${Number(n).toLocaleString('en-PH')}`

const TONE_CLS = {
  ok: 'text-emerald-800',
  soon: 'text-brand-dark',
  late: 'text-red-800',
  muted: 'text-muted',
}

export default function ItemCard({ item, availability, searchSuffix = '' }) {
  return (
    <Link
      to={`/item/${item.id}${searchSuffix}`}
      className="group flex flex-col overflow-hidden rounded-lg border border-line bg-white transition hover:border-brand-dark"
    >
      <div className="relative flex aspect-square items-center justify-center bg-surface text-4xl font-bold text-blue/60">
        {item.photo ? (
          <img src={item.photo} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          item.name.slice(0, 2)
        )}
        <span className="absolute left-2 top-2 rounded bg-white/95 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink shadow-xs">
          {item.qr_code}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-ink group-hover:text-brand-dark">
          {item.name}
        </h3>
        <p className="text-xs text-muted">{item.org}</p>
        <div className="mt-auto flex flex-col gap-1.5 pt-2">
          <div className="flex flex-wrap items-baseline justify-between gap-1">
            <span className="tabular text-sm font-bold text-brand-dark">
              {peso(item.price_per_day)}
              <span className="text-xs font-medium text-muted">/day</span>
            </span>
            {availability ? (
              <span className={`text-xs font-semibold ${TONE_CLS[availability.tone] ?? 'text-muted'}`}>
                {availability.label}
              </span>
            ) : (
              <StatusBadge status={item.status} />
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}
