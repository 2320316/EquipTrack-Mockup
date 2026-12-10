import { AlertCircle } from 'lucide-react'

export function ErrorBanner({ error, onRetry }) {
  if (!error) return null
  return (
    <div role="alert" className="my-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
      <div className="flex items-center gap-2">
        <AlertCircle size={18} className="shrink-0 text-red-700" aria-hidden="true" />
        <span>{error}</span>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-ghost !py-1.5" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}

export function LoadingNotice({ label = 'Loading…' }) {
  return (
    <p role="status" className="py-12 text-center text-sm font-medium text-muted">
      {label}
    </p>
  )
}
