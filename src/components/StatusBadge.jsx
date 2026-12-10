const MAP = {
  available: ['Available', 'border-emerald-200 bg-emerald-50 text-emerald-800'],
  reserved: ['Reserved', 'border-blue-200 bg-blue-50 text-blue-800'],
  borrowed: ['Borrowed', 'border-orange-200 bg-orange-50 text-brand-dark'],
  overdue: ['Overdue', 'border-red-300 bg-red-50 text-red-800'],
  surrendered: ['Awaiting check-in', 'border-amber-300 bg-amber-50 text-amber-900'],
  returned: ['Returned', 'border-slate-200 bg-slate-100 text-slate-700'],
  cancelled: ['Cancelled', 'border-slate-200 bg-slate-100 text-slate-700'],
  retired: ['Retired', 'border-slate-300 bg-slate-100 text-slate-700'],
}

export default function StatusBadge({ status }) {
  const [label, cls] = MAP[status] ?? [status, 'border-slate-200 bg-slate-100 text-slate-700']
  return <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{label}</span>
}
