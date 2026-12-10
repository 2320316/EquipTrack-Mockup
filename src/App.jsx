import { Link, Route, Routes } from 'react-router-dom'
import Header from './components/Header.jsx'
import Guard from './components/Guard.jsx'
import Home from './pages/Home.jsx'
import ItemPage from './pages/ItemPage.jsx'
import Login from './pages/Login.jsx'
import MyRentals from './pages/MyRentals.jsx'
import Scan from './pages/Scan.jsx'
import AdminLayout from './pages/admin/AdminLayout.jsx'
import Dashboard from './pages/admin/Dashboard.jsx'
import Inventory from './pages/admin/Inventory.jsx'
import Reservations from './pages/admin/Reservations.jsx'
import Labels from './pages/admin/Labels.jsx'

export default function App() {
  return (
    <>
      <a
        href="#main-content"
        className="visually-hidden focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-ink focus:shadow-md"
      >
        Skip to main content
      </a>
      <Header />
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-16 outline-none print:max-w-none print:px-0">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/item/:id" element={<ItemPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/rentals" element={<Guard><MyRentals /></Guard>} />
          <Route path="/scan" element={<Guard><Scan /></Guard>} />
          <Route path="/admin" element={<Guard role="admin"><AdminLayout /></Guard>}>
            <Route index element={<Dashboard />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="reservations" element={<Reservations />} />
            <Route path="labels" element={<Labels />} />
          </Route>
          <Route
            path="*"
            element={
              <section className="mx-auto max-w-md py-20 text-center">
                <h1 className="text-2xl font-bold">Page not found</h1>
                <p className="mt-2 text-sm text-muted">The page you’re looking for doesn’t exist or may have moved.</p>
                <Link to="/" className="btn btn-primary mt-5">Browse equipment</Link>
              </section>
            }
          />
        </Routes>
      </main>
    </>
  )
}
