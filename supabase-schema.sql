-- ============================================================
-- Aparcamientu — Supabase Schema & RLS Policies
-- Run this in the Supabase SQL Editor to set up the database.
-- ============================================================

-- 1. Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'moderator')),
  reputation integer not null default 0,
  created_at timestamptz not null default now()
);

-- For existing installs, add the new columns idempotently:
alter table public.profiles add column if not exists role text not null default 'user';
alter table public.profiles add column if not exists reputation integer not null default 0;

-- Promote initial moderator (matches MODERATOR_EMAILS in src/services/auth.ts)
update public.profiles set role = 'moderator'
  where id in (select id from auth.users where email = 'sergio3vd@gmail.com');

alter table public.profiles enable row level security;

create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', ''));
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Parked Cars (one per user, private)
create table if not exists public.parked_cars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lat double precision not null,
  lng double precision not null,
  created_at timestamptz not null default now(),
  unique(user_id) -- One car per user
);

alter table public.parked_cars enable row level security;

create policy "Users can read own parked car"
  on public.parked_cars for select
  using (auth.uid() = user_id);

create policy "Users can insert own parked car"
  on public.parked_cars for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own parked car"
  on public.parked_cars for delete
  using (auth.uid() = user_id);

-- 3. Free Spots (community-shared, with photo support)
create table if not exists public.free_spots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lat double precision not null,
  lng double precision not null,
  photo_url text,
  status text not null default 'active' check (status in ('active', 'expired', 'claimed')),
  report_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.free_spots add column if not exists report_count integer not null default 0;

alter table public.free_spots enable row level security;

-- Everyone authenticated can see active free spots
create policy "Authenticated users can read active spots"
  on public.free_spots for select
  using (auth.role() = 'authenticated');

create policy "Users can insert free spots"
  on public.free_spots for insert
  with check (auth.uid() = user_id);

create policy "Users can update own free spots"
  on public.free_spots for update
  using (auth.uid() = user_id);

create policy "Users can delete own free spots"
  on public.free_spots for delete
  using (auth.uid() = user_id);

-- Index for geo queries and status filtering
create index if not exists idx_free_spots_status on public.free_spots(status);
create index if not exists idx_free_spots_created on public.free_spots(created_at desc);

-- 3b. Spot Reports (community moderation)
create table if not exists public.spot_reports (
  id uuid primary key default gen_random_uuid(),
  spot_id uuid not null references public.free_spots(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('unavailable', 'occupied', 'wrong_location', 'spam')),
  created_at timestamptz not null default now(),
  unique (spot_id, user_id)
);

alter table public.spot_reports enable row level security;

create policy "Authenticated can insert reports"
  on public.spot_reports for insert
  with check (auth.uid() = user_id);

create policy "Authenticated can read reports"
  on public.spot_reports for select
  using (auth.role() = 'authenticated');

-- RPC: increment report count and auto-expire at 3 reports
create or replace function public.increment_report_count(spot_id_arg uuid)
returns void as $$
begin
  update public.free_spots
    set report_count = report_count + 1,
        status = case when report_count + 1 >= 3 then 'expired' else status end
    where id = spot_id_arg;
end;
$$ language plpgsql security definer;

-- Allow moderators to delete any free spot
create policy "Moderators can delete any spot"
  on public.free_spots for delete
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'moderator')
  );

-- 4. Spot Photos Storage Bucket
-- Run in Supabase Dashboard > Storage > Create bucket:
--   Name: spot_photos
--   Public: true
--   File size limit: 5MB
--   Allowed MIME types: image/jpeg, image/png, image/webp
--
-- Then add this storage policy via SQL:

-- Allow authenticated users to upload to spot_photos
-- create policy "Authenticated users can upload spot photos"
--   on storage.objects for insert
--   with check (
--     bucket_id = 'spot_photos'
--     and auth.role() = 'authenticated'
--   );

-- Allow public read of spot photos
-- create policy "Public can read spot photos"
--   on storage.objects for select
--   using (bucket_id = 'spot_photos');

-- Allow users to delete their own photos
-- create policy "Users can delete own spot photos"
--   on storage.objects for delete
--   using (
--     bucket_id = 'spot_photos'
--     and auth.uid()::text = (storage.foldername(name))[1]
--   );
