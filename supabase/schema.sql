-- EquipTrack Rental schema. Run once in the Supabase SQL editor, then seed.sql.
create extension if not exists "pgcrypto";

create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null,
  email text,
  role text not null default 'student' check (role in ('student','admin')),
  org text
);

create table if not exists items (
  id text primary key,
  name text not null,
  category text not null,
  org text not null,
  price_per_day numeric not null,
  status text not null default 'available'
    check (status in ('available','reserved','borrowed','surrendered','retired')),
  condition text,
  description text,
  qr_code text unique not null,
  photo text
);

create table if not exists reservations (
  id uuid primary key default gen_random_uuid(),
  item_id text not null references items(id),
  user_id uuid not null references profiles(id),
  start_date date not null,
  end_date date not null,
  status text not null default 'reserved'
    check (status in ('reserved','borrowed','returned','surrendered','cancelled')),
  check (end_date >= start_date)
);

create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  item_id text not null references items(id),
  user_id uuid references profiles(id),
  type text not null check (type in ('checkout','return','surrender')),
  note text,
  created_at timestamptz not null default now()
);

-- New sign-ups get a student profile. Promote an admin by hand:
--   update profiles set role = 'admin' where email = 'you@school.edu';
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)), new.email);
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

create or replace function is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin')
$$;

-- Date ranges of active bookings only (no user info), so students can see conflicts.
create or replace function item_bookings(p_item text)
returns table (start_date date, end_date date, status text)
language sql security definer set search_path = public as $$
  select start_date, end_date, status from reservations
  where item_id = p_item and status in ('reserved','borrowed')
$$;

alter table profiles enable row level security;
alter table items enable row level security;
alter table reservations enable row level security;
alter table transactions enable row level security;

create policy "profiles: read own or admin" on profiles for select using (id = auth.uid() or is_admin());

create policy "items: anyone can read" on items for select using (true);
create policy "items: admin can add" on items for insert with check (is_admin());
-- PROTOTYPE SHORTCUT: any signed-in user can update items so scans can change status.
-- For production, move checkout/return/surrender into security-definer functions.
create policy "items: signed-in can update" on items for update using (auth.uid() is not null);

create policy "reservations: read own or admin" on reservations for select using (user_id = auth.uid() or is_admin());
create policy "reservations: create own" on reservations for insert with check (user_id = auth.uid());
create policy "reservations: update own or admin" on reservations for update using (user_id = auth.uid() or is_admin());

create policy "transactions: read own or admin" on transactions for select using (user_id = auth.uid() or is_admin());
create policy "transactions: create own" on transactions for insert with check (user_id = auth.uid());

-- Live dashboard updates
alter publication supabase_realtime add table items, reservations, transactions;
