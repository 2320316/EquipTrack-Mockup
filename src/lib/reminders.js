import { dueTomorrow } from './rules.js'
import { fmt } from './dates.js'

// Prototype: builds the emails and logs them. In production the Supabase Edge Function
// (supabase/functions/due-reminders) sends them through Resend on a daily schedule.
export async function sendReminders(reservations, now) {
  const out = dueTomorrow(reservations, now).map((r) => ({
    id: r.id,
    to: r.user?.email ?? '(no email)',
    subject: `${r.item?.name} is due tomorrow (${fmt(r.end_date)})`,
  }))
  out.forEach((m) => console.log('[reminder email]', m))
  return out
}
