import { useId, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'

export default function Login() {
  const { login, signUp, isDemo } = useAuth()
  const nav = useNavigate()
  const from = useLocation().state?.from
  const [mode, setMode] = useState('in')
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)
  const emailHintId = useId()
  const passHintId = useId()

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function go(fn) {
    setBusy(true)
    setErr(null)
    try {
      const u = await fn()
      nav(from ?? (u.role === 'admin' ? '/admin' : '/'), { replace: true })
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-sm pt-8">
      <h1 className="text-2xl font-bold text-ink">{mode === 'in' ? 'Sign in to EquipTrack' : 'Create student account'}</h1>
      <div className="rule my-3" />

      {isDemo && (
        <div className="mb-5 rounded-lg border border-line bg-surface p-3.5 text-sm">
          <p className="mb-2 font-semibold text-ink">Quick demo sign-in (no password required):</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => go(() => login('student@demo.ph'))}>
              Daniel (student)
            </button>
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => go(() => login('aaron@demo.ph'))}>
              Aaron (student)
            </button>
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => go(() => login('admin@demo.ph'))}>
              Lab Admin
            </button>
          </div>
        </div>
      )}

      <form
        className="space-y-3.5"
        onSubmit={(e) => {
          e.preventDefault()
          void go(() => (mode === 'in' ? login(f.email, f.password) : signUp(f.name, f.email, f.password)))
        }}
      >
        {mode === 'up' && (
          <label className="block text-sm">
            <span className="mb-1 block font-semibold text-ink">Full name</span>
            <input
              required
              autoComplete="name"
              placeholder="e.g. Maria Cruz"
              className="field"
              value={f.name}
              onChange={set('name')}
            />
          </label>
        )}

        <label className="block text-sm">
          <span className="mb-1 block font-semibold text-ink">School or demo email</span>
          <span id={emailHintId} className="mb-1 block text-xs text-muted">Format: you@school.edu or student@demo.ph</span>
          <input
            required
            type="email"
            autoComplete="email"
            aria-describedby={emailHintId}
            placeholder="you@school.edu"
            className="field"
            value={f.email}
            onChange={set('email')}
          />
        </label>

        {!isDemo && (
          <label className="block text-sm">
            <span className="mb-1 block font-semibold text-ink">Password</span>
            <span id={passHintId} className="mb-1 block text-xs text-muted">At least 6 characters</span>
            <input
              required
              type="password"
              minLength={6}
              autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
              aria-describedby={passHintId}
              className="field"
              value={f.password}
              onChange={set('password')}
            />
          </label>
        )}

        {err && <p role="alert" className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">{err}</p>}

        <button type="submit" className="btn btn-primary w-full" disabled={busy}>
          {busy ? 'Signing in…' : mode === 'in' ? 'Sign in' : 'Create account'}
        </button>
      </form>

      <button
        type="button"
        className="mt-4 inline-flex min-h-[40px] items-center text-sm font-semibold text-brand-dark underline"
        onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setErr(null) }}
      >
        {mode === 'in' ? 'New here? Create an account' : 'Have an account? Sign in'}
      </button>
    </section>
  )
}
