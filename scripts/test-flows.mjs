import * as s from '../src/lib/store/local.js'
import { today, addDays } from '../src/lib/dates.js'
import { dueTomorrow, isOverdue } from '../src/lib/rules.js'

let fails = 0
const ok = (cond, name) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`); if (!cond) fails++ }
const throws = async (fn) => { try { await fn(); return null } catch (e) { return e.message } }
const now = today()
const D = 'u-student', A = 'u-other'

await s.reset()
const items = await s.listItems()
ok(items.length === 20, 'seed has 20 items')
const code = (id) => items.find((i) => i.id === id).qr_code

// Reserve + overlap
const scope = 'digital-oscilloscope-100mhz'
await s.createReservation({ item_id: scope, user_id: D, start_date: addDays(now, 2), end_date: addDays(now, 3) })
ok((await s.getItem(scope)).status === 'reserved', 'reserve sets item to reserved')
ok(!!(await throws(() => s.createReservation({ item_id: scope, user_id: A, start_date: addDays(now, 3), end_date: addDays(now, 5) }))), 'overlapping dates are rejected')
await s.createReservation({ item_id: scope, user_id: A, start_date: addDays(now, 4), end_date: addDays(now, 5) })
ok(true, 'non-overlapping dates are accepted')
ok(!!(await throws(() => s.createReservation({ item_id: scope, user_id: A, start_date: addDays(now, -1), end_date: now }))), 'past pickup is rejected')
ok(!!(await throws(() => s.createReservation({ item_id: 'soldering-station', user_id: A, start_date: now, end_date: addDays(now, 1) }))), 'cannot reserve over a borrowed item')

// Scan resolution
ok((await s.resolveScan(code('soldering-station'), D)).mode === 'return', 'borrower scanning borrowed item -> return')
ok((await s.resolveScan(code('soldering-station'), A)).mode === 'held_by_other', 'other student scanning borrowed item -> held_by_other')
ok((await s.resolveScan(code('arduino-starter-kit'), D)).mode === 'no_reservation', 'scan without reservation -> no_reservation')
ok((await s.resolveScan('NOPE', D)).mode === 'unknown', 'unknown code -> unknown')
ok((await s.resolveScan(code('fpga-development-board'), D)).mode === 'pickup', 'reserved item -> pickup')
ok(!!(await throws(() => s.checkout(code('arduino-starter-kit'), D))), 'checkout without reservation is rejected')

// Pickup -> return
await s.checkout(code('fpga-development-board'), D)
ok((await s.getItem('fpga-development-board')).status === 'borrowed', 'checkout sets borrowed')
ok((await s.resolveScan(code('fpga-development-board'), D)).mode === 'return', 'after pickup, scan offers return')
await s.returnItem(code('fpga-development-board'), D)
ok((await s.getItem('fpga-development-board')).status === 'available', 'return sets available')

// Surrender (early end of rental)
await s.surrender(code('soldering-station'), D, 'Project finished early')
ok((await s.getItem('soldering-station')).status === 'surrendered', 'surrender sets item to surrendered')
ok((await s.listReservations({ user_id: D })).find((r) => r.item_id === 'soldering-station').status === 'surrendered', 'reservation marked surrendered')
const tx = (await s.listTransactions()).find((t) => t.type === 'surrender')
ok(tx && tx.note === 'Project finished early', 'surrender logged with reason')
ok((await s.resolveScan(code('soldering-station'), D)).mode === 'unavailable', 'surrendered item awaits check-in')
await s.markAvailable('soldering-station')
ok((await s.getItem('soldering-station')).status === 'available', 'admin check-in makes it available')

// Overdue + reminders + cancel
const all = await s.listReservations()
ok(all.filter((r) => isOverdue(r, now)).some((r) => r.item_id === 'drawing-board-a2'), 'overdue detected')
await s.checkout(code('digital-oscilloscope-100mhz'), D).catch(() => {})
ok(dueTomorrow([{ status: 'borrowed', end_date: addDays(now, 1) }, { status: 'borrowed', end_date: now }], now).length === 1, 'due-tomorrow filter')
const myRes = (await s.listReservations({ user_id: A })).find((r) => r.item_id === 'surveying-tripod')
await s.cancelReservation(myRes.id)
ok((await s.getItem('surveying-tripod')).status === 'available', 'cancel frees the item')

// Admin CRUD
const created = await s.createItem({ name: 'Test Item', category: 'Lab tools', org: 'ECE Laboratory', price_per_day: 12 })
ok(/^EQT-0021$/.test(created.qr_code), 'new item gets next QR code')
await s.updateItem(created.id, { price_per_day: 15 })
ok((await s.getItem(created.id)).price_per_day === 15, 'edit item')
await s.retireItem(created.id)
ok((await s.getItem(created.id)).status === 'retired', 'retire item')
ok(!!(await throws(() => s.retireItem('drawing-board-a2'))), 'cannot retire borrowed item')

// Auth
ok((await s.auth.current()) === null, 'no session at start')
await s.auth.login('admin@demo.ph')
ok((await s.auth.current()).role === 'admin', 'admin login')
await s.auth.logout()
ok(!!(await throws(() => s.auth.login('nobody@x.ph'))), 'unknown email rejected')

console.log(fails ? `\n${fails} FAILED` : '\nAll checks passed')
process.exit(fails ? 1 : 0)
