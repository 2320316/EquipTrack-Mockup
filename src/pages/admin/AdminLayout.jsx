import { NavLink, Outlet } from 'react-router-dom'

const tab = ({ isActive }) =>
  `chip ${isActive ? 'border-brand-dark bg-brand text-ink' : 'border-line bg-white text-ink hover:border-brand-dark'}`

export default function AdminLayout() {
  return (
    <section className="pt-6">
      <h1 className="text-2xl font-bold text-ink print:hidden">Lab Admin</h1>
      <div className="rule my-3 print:hidden" />
      <nav className="mb-5 flex flex-wrap gap-2 print:hidden" aria-label="Admin">
        <NavLink to="/admin" end className={tab}>Dashboard</NavLink>
        <NavLink to="/admin/inventory" className={tab}>Inventory</NavLink>
        <NavLink to="/admin/reservations" className={tab}>Reservations &amp; log</NavLink>
        <NavLink to="/admin/labels" className={tab}>QR labels</NavLink>
      </nav>
      <Outlet />
    </section>
  )
}
