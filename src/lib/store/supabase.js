// Same interface as local.js, backed by Supabase. See supabase/schema.sql.
import { supabase } from '../supabase.js'
import { today } from '../dates.js'
import {
  validateDates, hasConflict, nextItemStatus, resolveScan as resolve, scanMessage, nextQr, uniqueId,
} from '../rules.js'

const must = ({ data, error }) => {
  if (error) throw new Error(error.message)
  return data
}
const JOIN = '*, item:items(id,name,category,org,qr_code,price_per_day), user:profiles(name,email)'

export const listBookings = async (item_id) => must(await supabase.rpc('item_bookings', { p_item: item_id }))
async function syncItem(item) {
  const next = nextItemStatus(item.status, await listBookings(item.id))
  if (next !== item.status) must(await supabase.from('items').update({ status: next }).eq('id', item.id))
}
const log = async (type, item_id, user_id, note = null) => must(await supabase.from('transactions').insert({ type, item_id, user_id, note }))

export function subscribe(cb) {
  const ch = supabase.channel(`eqt-${Math.random().toString(36).slice(2)}`)
  for (const table of ['items', 'reservations', 'transactions']) ch.on('postgres_changes', { event: '*', schema: 'public', table }, cb)
  ch.subscribe()
  return () => supabase.removeChannel(ch)
}
export const reset = async () => {}

export const listItems = async () => must(await supabase.from('items').select('*').order('name'))
export const getItem = async (id) => must(await supabase.from('items').select('*').eq('id', id).maybeSingle())

export async function createItem(input) {
  const rows = must(await supabase.from('items').select('id,qr_code'))
  const item = {
    name: input.name.trim(), category: input.category, org: input.org.trim(), condition: input.condition || null,
    description: input.description || null, price_per_day: Number(input.price_per_day), status: 'available',
    id: uniqueId(input.name, rows.map((r) => r.id)), qr_code: nextQr(rows.map((r) => r.qr_code)),
  }
  must(await supabase.from('items').insert(item))
  return item
}
export async function updateItem(id, patch) {
  const allowed = ['name', 'category', 'org', 'condition', 'description', 'price_per_day']
  const clean = Object.fromEntries(Object.entries(patch).filter(([k]) => allowed.includes(k)))
  if ('price_per_day' in clean) clean.price_per_day = Number(clean.price_per_day)
  must(await supabase.from('items').update(clean).eq('id', id))
}
export async function retireItem(id) {
  const b = await listBookings(id)
  if (b.some((x) => x.status === 'borrowed')) throw new Error('This item is currently borrowed. Retire it after it is returned.')
  must(await supabase.from('items').update({ status: 'retired' }).eq('id', id))
}
export async function markAvailable(id) {
  must(await supabase.from('items').update({ status: 'available' }).eq('id', id))
  await syncItem({ id, status: 'available' })
}

export async function listReservations({ user_id } = {}) {
  let q = supabase.from('reservations').select(JOIN).order('start_date')
  if (user_id) q = q.eq('user_id', user_id)
  return must(await q)
}

export async function createReservation({ item_id, user_id, start_date, end_date }) {
  const now = today()
  const bad = validateDates(start_date, end_date, now)
  if (bad) throw new Error(bad)
  const item = await getItem(item_id)
  if (!item || item.status === 'retired') throw new Error('This item is not available for rental.')
  if (hasConflict(await listBookings(item_id), start_date, end_date, now)) throw new Error('Those dates overlap an existing reservation. Pick other dates.')
  const r = must(await supabase.from('reservations').insert({ item_id, user_id, start_date, end_date }).select().single())
  await syncItem(item)
  return r
}
export async function cancelReservation(id) {
  const r = must(await supabase.from('reservations').update({ status: 'cancelled' }).eq('id', id).eq('status', 'reserved').select().maybeSingle())
  if (!r) throw new Error('Only reserved items can be cancelled.')
  await syncItem(await getItem(r.item_id))
}

async function scanState(code, userId) {
  const item = must(await supabase.from('items').select('*').eq('qr_code', String(code).trim().toUpperCase()).maybeSingle())
  if (!item) return { mode: 'unknown' }
  const mine = must(await supabase.from('reservations').select('*').eq('item_id', item.id).eq('user_id', userId))
  return { item, ...resolve(item, mine, userId, today()) }
}
export const resolveScan = scanState

async function guarded(code, userId, mode) {
  const s = await scanState(code, userId)
  if (s.mode !== mode) throw new Error(scanMessage(s))
  return s
}
const setRes = async (id, status) => must(await supabase.from('reservations').update({ status }).eq('id', id))

export async function checkout(code, userId) {
  const s = await guarded(code, userId, 'pickup')
  await setRes(s.reservation.id, 'borrowed')
  await syncItem(s.item)
  await log('checkout', s.item.id, userId)
  return { item: s.item, due: s.reservation.end_date }
}
export async function returnItem(code, userId) {
  const s = await guarded(code, userId, 'return')
  await setRes(s.reservation.id, 'returned')
  await syncItem({ ...s.item, status: 'available' })
  await log('return', s.item.id, userId)
  return { item: s.item }
}
export async function surrender(code, userId, reason) {
  const s = await guarded(code, userId, 'return')
  await setRes(s.reservation.id, 'surrendered')
  must(await supabase.from('items').update({ status: 'surrendered' }).eq('id', s.item.id))
  await log('surrender', s.item.id, userId, reason || null)
  return { item: s.item }
}
export async function listTransactions(limit = 100) {
  return must(await supabase.from('transactions').select('*, item:items(name,qr_code), user:profiles(name)').order('created_at', { ascending: false }).limit(limit))
}

const profile = async (id) => must(await supabase.from('profiles').select('*').eq('id', id).maybeSingle())
export const auth = {
  isDemo: false,
  async current() {
    const { data } = await supabase.auth.getSession()
    return data.session ? profile(data.session.user.id) : null
  },
  async login(email, password) {
    must(await supabase.auth.signInWithPassword({ email, password }))
    return auth.current()
  },
  async signUp(name, email, password) {
    const d = must(await supabase.auth.signUp({ email, password, options: { data: { name } } }))
    if (!d.session) throw new Error('Check your email to confirm your account, then sign in.')
    return auth.current()
  },
  async logout() { await supabase.auth.signOut() },
  onChange(cb) {
    const { data } = supabase.auth.onAuthStateChange(() => auth.current().then(cb))
    return () => data.subscription.unsubscribe()
  },
}
