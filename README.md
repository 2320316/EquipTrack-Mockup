# EquipTrack Rental (prototype)

    npm install
    npm run dev          # demo mode: runs on browser-local data, no setup
    npm test             # business-flow checks (reserve, overlap, pickup, return, surrender, admin)

Demo accounts (no password): student@demo.ph, aaron@demo.ph, admin@demo.ph. See `DEMO.md` for the 5-minute script.

## Supabase mode (optional)
1. Run `supabase/schema.sql`, then `supabase/seed.sql` in the SQL editor.
2. Copy `.env.example` to `.env` and fill in the URL and anon key.
3. Sign up in the app, then promote yourself: `update profiles set role='admin' where email='you@school.edu';`
4. Reminders: deploy `supabase/functions/due-reminders` and schedule it daily (see the file header).

Supabase mode is written to the same interface as demo mode but has not been run against a live project.
Row-level security is prototype-grade: signed-in users can update item status so scans work (see comment in schema.sql).

## Layout
- `src/lib/rules.js` pure business rules (overlap, scan resolution, status transitions)
- `src/lib/store/local.js` and `supabase.js` the two backends, same API
- `src/pages/` student pages; `src/pages/admin/` admin pages
