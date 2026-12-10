// Zero-setup store: everything lives in localStorage (or memory under node).
import { SEED_ITEMS } from '../../data/seed.js'
import { today, addDays } from '../dates.js'
import {
  ACTIVE, validateDates, hasConflict, nextItemStatus, resolveScan as resolve,
  scanMessage, nextQr, uniqueId,
} from '../rules.js'

const KEY = 'eqt-db-v2'
const SESSION = 'eqt-session'
const mem = {}
const storage =
  typeof localStorage !== 'undefined'
    ? localStorage
    : { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v }, removeItem: (k) => { delete mem[k] } }

const listeners = new Set()
const authListeners = new Set()
const uid = () => Math.random().toString(36).slice(2, 10)
const clone = (x) => JSON.parse(JSON.stringify(x))

export const DEMO_ACCOUNTS = [
  { id: 'u-student', name: 'Daniel Santos', email: 'student@demo.ph', role: 'student', org: 'CPE' },
  { id: 'u-other', name: 'Aaron Altar', email: 'aaron@demo.ph', role: 'student', org: 'CPE' },
  { id: 'u-admin', name: 'Lab Admin', email: 'admin@demo.ph', role: 'admin', org: 'ECE Laboratory' },
]

function seedDb() {
  const now = today()
  const res = (item_id, user_id, s, e, status) => ({ id: uid(), item_id, user_id, start_date: addDays(now, s), end_date: addDays(now, e), status })
  const reservations = [
    res('soldering-station', 'u-student', -3, 1, 'borrowed'),
    res('drawing-board-a2', 'u-other', -8, -2, 'borrowed'),
    res('fpga-development-board', 'u-student', 1, 4, 'reserved'),
    res('surveying-tripod', 'u-other', 2, 3, 'reserved'),
  ]
  const transactions = reservations
    .filter((r) => r.status === 'borrowed')
    .map((r) => ({ id: uid(), item_id: r.item_id, user_id: r.user_id, type: 'checkout', note: null, created_at: new Date(Date.now() - 86400000 * 2).toISOString() }))
  return { items: clone(SEED_ITEMS), reservations, transactions, profiles: clone(DEMO_ACCOUNTS) }
}

const load = () => {
  const raw = storage.getItem(KEY)
  if (raw) return JSON.parse(raw)
  const db = seedDb()
  storage.setItem(KEY, JSON.stringify(db))
  return db
}
const commit = (db) => {
  storage.setItem(KEY, JSON.stringify(db))
  listeners.forEach((f) => f())
}
if (typeof window !== 'undefined') window.addEventListener('storage', () => { listeners.forEach((f) => f()); authListeners.forEach((f) => auth.current().then(f)) })

const active = (db, itemId) => db.reservations.filter((r) => r.item_id === itemId && ACTIVE.includes(r.status))
const syncItem = (db, itemId) => {
  const it = db.items.find((i) => i.id === itemId)
  if (it) it.status = nextItemStatus(it.status, active(db, itemId))
}
const log = (db, type, item_id, user_id, note = null) =>
  db.transactions.push({ id: uid(), item_id, user_id, type, note, created_at: new Date().toISOString() })
const join = (db, r) => ({ ...r, item: db.items.find((i) => i.id === r.item_id), user: db.profiles.find((p) => p.id === r.user_id) })

export const subscribe = (cb) => { listeners.add(cb); return () => listeners.delete(cb) }
export const reset = async () => { storage.removeItem(KEY); listeners.forEach((f) => f()) }

// ----- items -----
export const listItems = async () => clone(load().items).sort((a, b) => a.name.localeCompare(b.name))
export const getItem = async (id) => clone(load().items.find((i) => i.id === id) ?? null)

export async function createItem(input) {
  const db = load()
  const item = {
    name: input.name.trim(), category: input.category, org: input.org.trim(), condition: input.condition || null,
    description: input.description || null, price_per_day: Number(input.price_per_day), photo: null, status: 'available',
    id: uniqueId(input.name, db.items.map((i) => i.id)),
    qr_code: nextQr(db.items.map((i) => i.qr_code)),
  }
  db.items.push(item)
  commit(db)
  return clone(item)
}

export async function updateItem(id, patch) {
  const db = load()
  const it = db.items.find((i) => i.id === id)
  if (!it) throw new Error('Item not found.')
  for (const k of ['name', 'category', 'org', 'condition', 'description']) if (k in patch) it[k] = patch[k]
  if ('price_per_day' in patch) it.price_per_day = Number(patch.price_per_day)
  commit(db)
  return clone(it)
}

export async function retireItem(id) {
  const db = load()
  const it = db.items.find((i) => i.id === id)
  if (active(db, id).some((r) => r.status === 'borrowed')) throw new Error('This item is currently borrowed. Retire it after it is returned.')
  it.status = 'retired'
  commit(db)
}

export async function markAvailable(id) {
  const db = load()
  const it = db.items.find((i) => i.id === id)
  if (!it) throw new Error('Item not found.')
  it.status = 'available'
  syncItem(db, id)
  commit(db)
}

// ----- reservations -----
export async function listReservations({ user_id } = {}) {
  const db = load()
  return clone(db.reservations.filter((r) => !user_id || r.user_id === user_id).map((r) => join(db, r)).sort((a, b) => a.start_date.localeCompare(b.start_date)))
}
export const listBookings = async (item_id) => clone(active(load(), item_id).map(({ start_date, end_date, status }) => ({ start_date, end_date, status })))

export async function createReservation({ item_id, user_id, start_date, end_date }) {
  const now = today()
  const bad = validateDates(start_date, end_date, now)
  if (bad) throw new Error(bad)
  const db = load()
  const item = db.items.find((i) => i.id === item_id)
  if (!item || item.status === 'retired') throw new Error('This item is not available for rental.')
  if (hasConflict(active(db, item_id), start_date, end_date, now)) throw new Error('Those dates overlap an existing reservation. Pick other dates.')
  const r = { id: uid(), item_id, user_id, start_date, end_date, status: 'reserved' }
  db.reservations.push(r)
  syncItem(db, item_id)
  commit(db)
  return clone(r)
}

export async function cancelReservation(id) {
  const db = load()
  const r = db.reservations.find((x) => x.id === id)
  if (!r || r.status !== 'reserved') throw new Error('Only reserved items can be cancelled.')
  r.status = 'cancelled'
  syncItem(db, r.item_id)
  commit(db)
}

// ----- scanning -----
function scanState(db, code, userId) {
  const item = db.items.find((i) => i.qr_code === String(code).trim().toUpperCase())
  if (!item) return { mode: 'unknown' }
  const mine = db.reservations.filter((r) => r.item_id === item.id && r.user_id === userId)
  return { item, ...resolve(item, mine, userId, today()) }
}
export const resolveScan = async (code, userId) => clone(scanState(load(), code, userId))

function guarded(code, userId, mode) {
  const db = load()
  const s = scanState(db, code, userId)
  if (s.mode !== mode) throw new Error(scanMessage(s))
  return { db, s, r: db.reservations.find((x) => x.id === s.reservation.id) }
}

export async function checkout(code, userId) {
  const { db, s, r } = guarded(code, userId, 'pickup')
  r.status = 'borrowed'
  syncItem(db, s.item.id)
  log(db, 'checkout', s.item.id, userId)
  commit(db)
  return { item: clone(s.item), due: r.end_date }
}

export async function returnItem(code, userId) {
  const { db, s, r } = guarded(code, userId, 'return')
  r.status = 'returned'
  syncItem(db, s.item.id)
  log(db, 'return', s.item.id, userId)
  commit(db)
  return { item: clone(s.item) }
}

// Surrender = borrower gives the item up early and ends the rental.
// The item waits in "awaiting check-in" until an admin confirms it.
export async function surrender(code, userId, reason) {
  const { db, s, r } = guarded(code, userId, 'return')
  r.status = 'surrendered'
  db.items.find((i) => i.id === s.item.id).status = 'surrendered'
  log(db, 'surrender', s.item.id, userId, reason || null)
  commit(db)
  return { item: clone(s.item) }
}

export async function listTransactions(limit = 100) {
  const db = load()
  return clone(db.transactions.map((t) => ({ ...t, item: db.items.find((i) => i.id === t.item_id), user: db.profiles.find((p) => p.id === t.user_id) }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit))
}

// ----- auth (demo: no passwords) -----
const notifyAuth = () => authListeners.forEach((f) => auth.current().then(f))
export const auth = {
  isDemo: true,
  async current() {
    const id = storage.getItem(SESSION)
    return id ? clone(load().profiles.find((p) => p.id === id) ?? null) : null
  },
  async login(email) {
    const p = load().profiles.find((x) => x.email.toLowerCase() === String(email).trim().toLowerCase())
    if (!p) throw new Error('No account with that email. Use a demo account or create one.')
    storage.setItem(SESSION, p.id)
    notifyAuth()
    return clone(p)
  },
  async signUp(name, email) {
    const db = load()
    if (db.profiles.some((x) => x.email.toLowerCase() === email.trim().toLowerCase())) throw new Error('An account with that email already exists.')
    const p = { id: `u-${uid()}`, name: name.trim(), email: email.trim(), role: 'student', org: null }
    db.profiles.push(p)
    commit(db)
    storage.setItem(SESSION, p.id)
    notifyAuth()
    return clone(p)
  },
  async logout() { storage.removeItem(SESSION); notifyAuth() },
  onChange(cb) { authListeners.add(cb); return () => authListeners.delete(cb) },
}
