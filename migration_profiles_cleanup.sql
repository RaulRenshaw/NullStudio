-- ============================================================================
-- Profiles normalization and legacy users cleanup
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  name text not null default '',
  role text not null default 'Cliente',
  status text not null default 'Ativo',
  avatar text default '',
  phone text default '',
  address text default '',
  created_at timestamptz not null default now()
);

-- Backfill from auth.users first
insert into public.profiles (id, email, name, role, status)
select
  au.id,
  coalesce(au.email, ''),
  coalesce(au.raw_user_meta_data->>'full_name', split_part(coalesce(au.email, ''), '@', 1), ''),
  'Cliente',
  'Ativo'
from auth.users au
on conflict (id) do update
set email = excluded.email,
    name = case when public.profiles.name = '' then excluded.name else public.profiles.name end;

-- Merge legacy rows from public.users when IDs are valid UUIDs
insert into public.profiles (id, email, name, role, status, avatar, phone, address)
select
  u.id::uuid,
  coalesce(u.email, ''),
  coalesce(u.name, split_part(coalesce(u.email, ''), '@', 1), ''),
  coalesce(u.role, 'Cliente'),
  coalesce(u.status, 'Ativo'),
  coalesce(u.avatar, ''),
  coalesce(u.phone, ''),
  coalesce(u.address, '')
from public.users u
where u.id ~* '^[0-9a-f-]{36}$'
on conflict (id) do update
set email = excluded.email,
    name = excluded.name,
    role = excluded.role,
    status = excluded.status,
    avatar = excluded.avatar,
    phone = excluded.phone,
    address = excluded.address;

-- Keep profiles in sync when auth user is created/updated
create or replace function public.sync_profile_from_auth_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, email, name, role, status)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, ''), '@', 1), ''),
    'Cliente',
    'Ativo'
  )
  on conflict (id) do update
  set email = excluded.email,
      name = excluded.name;
  return new;
end;
$$;

drop trigger if exists trg_sync_profile_from_auth_user on auth.users;
create trigger trg_sync_profile_from_auth_user
after insert or update of email, raw_user_meta_data on auth.users
for each row execute function public.sync_profile_from_auth_user();

-- users table becomes minimal legacy mapping only (no address/phone/password)
alter table if exists public.users alter column password drop not null;
alter table if exists public.users drop column if exists password;
alter table if exists public.users drop column if exists avatar;
alter table if exists public.users drop column if exists phone;
alter table if exists public.users drop column if exists address;

-- Ensure minimal columns remain
alter table if exists public.users add column if not exists name text;
alter table if exists public.users add column if not exists email text;
alter table if exists public.users add column if not exists role text;
alter table if exists public.users add column if not exists status text;

-- Recommended RLS for profiles
alter table public.profiles enable row level security;
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
