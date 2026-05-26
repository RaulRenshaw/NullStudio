-- 1) Profiles table linked to auth.users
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

insert into public.profiles (id, email, name, role, status, avatar, phone, address)
select
  case when u.id ~* '^[0-9a-f-]{36}$' then u.id::uuid else null end,
  u.email,
  coalesce(u.name, split_part(u.email, '@', 1)),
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

alter table public.users alter column password drop not null;

-- 2) Orders hardening + display id
alter table public.orders
  alter column id type uuid using id::uuid;

alter table public.orders
  alter column id set default gen_random_uuid();

alter table public.orders
  add column if not exists display_id text unique,
  add column if not exists payment_status text not null default 'pending',
  add column if not exists stripe_session_id text unique,
  add column if not exists payment_intent_id text;

create sequence if not exists public.orders_display_id_seq;

create or replace function public.generate_order_display_id()
returns trigger
language plpgsql
as $$
begin
  if new.display_id is null or new.display_id = '' then
    new.display_id := 'PED-' || lpad(nextval('public.orders_display_id_seq')::text, 6, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_generate_order_display_id on public.orders;
create trigger trg_generate_order_display_id
before insert on public.orders
for each row execute function public.generate_order_display_id();

-- 3) RLS policies
alter table public.profiles enable row level security;
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

alter table public.orders enable row level security;
drop policy if exists "orders_select_own" on public.orders;
drop policy if exists "orders_insert_own" on public.orders;
drop policy if exists "orders_update_own" on public.orders;
create policy "orders_select_own" on public.orders for select using (user_id ~* '^[0-9a-f-]{36}$' and auth.uid() = user_id::uuid);
create policy "orders_insert_own" on public.orders for insert with check (user_id ~* '^[0-9a-f-]{36}$' and auth.uid() = user_id::uuid);
create policy "orders_update_own" on public.orders for update using (user_id ~* '^[0-9a-f-]{36}$' and auth.uid() = user_id::uuid) with check (user_id ~* '^[0-9a-f-]{36}$' and auth.uid() = user_id::uuid);

-- Catalog public read-only for clients
alter table public.products enable row level security;
drop policy if exists "Permitir modificações por todos no catálogo" on public.products;
drop policy if exists "products_public_read" on public.products;
create policy "products_public_read" on public.products for select using (true);

alter table public.categories enable row level security;
drop policy if exists "Permitir modificações por todos (Console/Admin)" on public.categories;
drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read" on public.categories for select using (true);
