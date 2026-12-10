import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { HelpCircle } from 'lucide-react'
import Logo from './Logo.jsx'
import HowItWorksDialog from './HowItWorksDialog.jsx'
import { useAuth } from '../lib/auth.jsx'

const navLinkClass = ({ isActive }) =>
  `inline-flex items-center rounded-md px-3 py-2 text-sm font-semibold transition min-h-[var(--target-size)] ${
    isActive
      ? 'text-ink underline decoration-brand-dark decoration-2 underline-offset-8'
      : 'text-ink hover:bg-surface hover:text-brand-dark'
  }`

export default function Header() {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const [guideOpen, setGuideOpen] = useState(false)

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
          <Link to="/" className="inline-flex min-h-[var(--target-size)] items-center rounded-md pr-1">
            <Logo />
          </Link>
          <nav className="ml-auto flex flex-wrap items-center gap-1" aria-label="Main">
            <NavLink to="/" end className={navLinkClass}>Browse</NavLink>
            {user && <NavLink to="/rentals" className={navLinkClass}>My rentals</NavLink>}
            {user && <NavLink to="/scan" className={navLinkClass}>Scan</NavLink>}
            {user?.role === 'admin' && <NavLink to="/admin" className={navLinkClass}>Admin</NavLink>}
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="inline-flex min-h-[var(--target-size)] items-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold text-muted transition hover:bg-surface hover:text-ink"
            >
              <HelpCircle size={16} aria-hidden="true" />
              <span>Guide</span>
            </button>
            {user ? (
              <button
                type="button"
                className="btn btn-ghost ml-1"
                onClick={async () => { await logout(); nav('/') }}
              >
                <span>Sign out</span>
                <span className="rounded bg-surface px-1.5 py-0.5 text-xs font-semibold text-muted">
                  {user.name.split(' ')[0]} · {user.role === 'admin' ? 'Admin' : 'Student'}
                </span>
              </button>
            ) : (
              <Link to="/login" className="btn btn-primary ml-1">Sign in</Link>
            )}
          </nav>
        </div>
      </header>
      <HowItWorksDialog open={guideOpen} onClose={() => setGuideOpen(false)} />
    </>
  )
}
