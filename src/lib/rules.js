// Pure business rules shared by the local and Supabase stores.
import { overlaps, daysBetween } from './dates.js'

export const ACTIVE = ['reserved', 'borrowed']

export function validateDates(start, end, now) {
  if (!start || !end) return 'Choose pickup and return dates.'
  if (end < start) return 'Return date must be on or after pickup.'
  if (start < now) return 'Pickup date cannot be in the past.'
  return null
}

// bookings: [{start_date, end_date, status}] that are active for one item.
// A borrowed item blocks its slot until it is actually returned (even if overdue).
export function hasConflict(bookings, start, end, now) {
  return bookings.some((b) => {
    const blockedUntil = b.status === 'borrowed' && b.end_date < now ? now : b.end_date
    return overlaps(b.start_date, blockedUntil, start, end)
  })
}

export function nextItemStatus(current, bookings) {
  if (current === 'retired' || current === 'surrendered') return current
  if (bookings.some((b) => b.status === 'borrowed')) return 'borrowed'
  if (bookings.some((b) => b.status === 'reserved')) return 'reserved'
  return 'available'
}

// What should the scan page offer this person for this item?
// mine = this user's reservations for the item.
export function resolveScan(item, mine, userId, now) {
  if (!item) return { mode: 'unknown' }
  if (item.status === 'retired') return { mode: 'unavailable', reason: 'retired' }
  const borrowed = mine.find((r) => r.status === 'borrowed')
  if (borrowed) return { mode: 'return', reservation: borrowed }
  if (item.status === 'borrowed') return { mode: 'held_by_other' }
  if (item.status === 'surrendered') return { mode: 'unavailable', reason: 'awaiting_checkin' }
  const next = mine
    .filter((r) => r.status === 'reserved' && r.end_date >= now)
    .sort((a, b) => a.start_date.localeCompare(b.start_date))[0]
  if (next) return { mode: 'pickup', reservation: next }
  return { mode: 'no_reservation' }
}

export function scanMessage(r) {
  switch (r.mode) {
    case 'unknown': return 'This code does not match any item.'
    case 'held_by_other': return 'This item is currently borrowed by someone else.'
    case 'no_reservation': return 'You have no reservation for this item. Reserve it first.'
    case 'unavailable':
      return r.reason === 'retired' ? 'This item has been retired.' : 'This item was returned early and is waiting for admin check-in.'
    default: return 'Nothing to do for this item.'
  }
}

export const isOverdue = (r, now) => r.status === 'borrowed' && r.end_date < now

export function dueLabel(r, now) {
  if (r.status !== 'borrowed') return null
  const left = daysBetween(now, r.end_date)
  if (left < 0) return { text: `Overdue by ${-left} day${left === -1 ? '' : 's'}`, tone: 'late' }
  if (left === 0) return { text: 'Due today', tone: 'soon' }
  if (left === 1) return { text: 'Due tomorrow', tone: 'soon' }
  return { text: `${left} days left`, tone: 'ok' }
}

export const nextQr = (codes) =>
  `EQT-${String(Math.max(0, ...codes.map((c) => parseInt(String(c).replace(/\D/g, ''), 10) || 0)) + 1).padStart(4, '0')}`

export const uniqueId = (name, ids) => {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'item'
  let id = base
  let n = 2
  while (ids.includes(id)) id = `${base}-${n++}`
  return id
}

// Reminder job: borrowed items due tomorrow.
export const dueTomorrow = (reservations, now) =>
  reservations.filter((r) => r.status === 'borrowed' && daysBetween(now, r.end_date) === 1)
