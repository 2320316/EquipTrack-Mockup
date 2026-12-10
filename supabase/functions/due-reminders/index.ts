// Daily job: email students whose borrowed item is due tomorrow.
// Deploy:  supabase functions deploy due-reminders
// Secrets: supabase secrets set RESEND_API_KEY=... FROM_EMAIL="EquipTrack <noreply@yourdomain>"
// Schedule it daily (Dashboard > Database > Cron, or pg_cron) with an HTTP call to this function.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async () => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const t = new Date(Date.now() + 8 * 3600_000 + 86400_000) // tomorrow, Philippine time
  const tomorrow = t.toISOString().slice(0, 10)

  const { data, error } = await db
    .from('reservations')
    .select('end_date, item:items(name), user:profiles(name,email)')
    .eq('status', 'borrowed')
    .eq('end_date', tomorrow)
  if (error) return new Response(error.message, { status: 500 })

  let sent = 0
  for (const r of data ?? []) {
    if (!r.user?.email) continue
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: Deno.env.get('FROM_EMAIL'),
        to: r.user.email,
        subject: `${r.item.name} is due tomorrow`,
        text: `Hi ${r.user.name}, your rental of ${r.item.name} is due tomorrow (${r.end_date}). Scan its QR code to return it, or to surrender it if you no longer need it.`,
      }),
    })
    if (res.ok) sent++
  }
  return new Response(JSON.stringify({ due: data?.length ?? 0, sent }), { headers: { 'Content-Type': 'application/json' } })
})
