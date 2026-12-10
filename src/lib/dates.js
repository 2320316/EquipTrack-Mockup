export const today = () => {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}
const parse = (s) => new Date(`${s}T00:00:00Z`)
export const addDays = (s, n) => {
  const d = parse(s)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000)
export const rentalDays = (a, b) => daysBetween(a, b) + 1
export const overlaps = (a1, a2, b1, b2) => a1 <= b2 && b1 <= a2
export const fmt = (s) => parse(s).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', timeZone: 'UTC' })
export const fmtRange = (a, b) => (a === b ? fmt(a) : `${fmt(a)} – ${fmt(b)}`)
