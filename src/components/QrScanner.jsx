import { useEffect, useId, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { Camera, RefreshCw } from 'lucide-react'

// Camera QR scanner. Needs HTTPS (or localhost) and camera permission.
export default function QrScanner({ onScan, active }) {
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [starting, setStarting] = useState(false)
  const regionId = useId().replace(/:/g, '')
  const cb = useRef(onScan)
  cb.current = onScan

  useEffect(() => {
    if (!active) {
      setStarting(false)
      return
    }
    setError(null)
    setStarting(true)
    const scanner = new Html5Qrcode(regionId)
    let started = false
    let cancelled = false
    let handled = false

    const safeStop = async () => {
      if (!started) return
      try {
        await scanner.stop()
      } catch {
        // Ignore stop errors when camera never finished starting or already stopped
      }
      try {
        scanner.clear()
      } catch {
        // Ignore clear errors if DOM was already unmounted
      }
    }

    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (text) => {
          if (handled || cancelled) return
          handled = true
          cb.current(text)
        },
        () => {}
      )
      .then(() => {
        started = true
        if (cancelled) {
          void safeStop()
          return
        }
        setStarting(false)
      })
      .catch((err) => {
        if (cancelled) return
        setStarting(false)
        const name = err?.name || ''
        if (name === 'AbortError') return
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setError('Camera permission was blocked. Enable camera access in your browser settings, or enter the item code below.')
        } else {
          setError('Camera unavailable on this device or connection. Enter the item code below, or retry camera.')
        }
      })

    return () => {
      cancelled = true
      void safeStop()
    }
  }, [active, attempt, regionId])

  if (!active) return null

  return (
    <div>
      <div className="relative mx-auto w-full max-w-sm overflow-hidden rounded-lg border border-line bg-surface">
        <div id={regionId} className="w-full" style={{ minHeight: 240 }} />
        {starting && !error && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface/90 text-sm font-medium text-muted">
            <Camera size={24} aria-hidden="true" />
            <span>Starting camera…</span>
          </div>
        )}
      </div>
      {error && (
        <div role="alert" className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          <p>{error}</p>
          <button
            type="button"
            className="btn btn-ghost mt-2 !py-1.5"
            onClick={() => setAttempt((a) => a + 1)}
          >
            <RefreshCw size={14} aria-hidden="true" /> Retry camera
          </button>
        </div>
      )}
    </div>
  )
}
