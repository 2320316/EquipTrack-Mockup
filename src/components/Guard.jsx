import { Link, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../lib/auth.jsx'
import { LoadingNotice } from './PageState.jsx'

// <Guard> requires sign-in; <Guard role="admin"> also requires that role.
export default function Guard({ role, children }) {
  const { user, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <LoadingNotice label="Checking session…" />
  if (!user) return <NavigateToLogin from={`${loc.pathname}${loc.search}`} />
  if (role && user.role !== role) {
    return (
      <section className="mx-auto max-w-md py-16 text-center">
        <ShieldAlert size={36} className="mx-auto text-brand-dark" aria-hidden="true" />
        <h1 className="mt-3 text-xl font-bold">Lab admin access required</h1>
        <p className="mt-2 text-sm text-muted">
          You are signed in as {user.name} ({user.role}). Only lab administrators can open this section.
        </p>
        <Link to="/" className="btn btn-primary mt-5">Back to equipment</Link>
      </section>
    )
  }
  return children
}

import { Navigate } from 'react-router-dom'
function NavigateToLogin({ from }) {
  return <Navigate to="/login" state={{ from }} replace />
}
