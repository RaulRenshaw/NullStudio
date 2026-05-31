-- ============================================================================
-- VoidShop production RLS hardening and auth-race support
-- ============================================================================
-- Applied to Supabase project rssgyqfsbglvousjnlpn on 2026-05-30.
-- Keep this file as the local record of the production migration.

create schema if not exists private;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'Administrador'
      and p.status = 'Ativo'
  );
$$;

create or replace function private.can_update_profile(target_id uuid, next_role text, next_status text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    private.is_admin()
    or (
      target_id = (select auth.uid())
      and exists (
        select 1
        from public.profiles p
        where p.id = target_id
          and p.role = next_role
          and p.status = next_status
      )
    );
$$;

revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;
revoke all on function private.is_admin() from public, anon, authenticated;
revoke all on function private.can_update_profile(uuid, text, text) from public, anon, authenticated;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.can_update_profile(uuid, text, text) to authenticated;

revoke execute on function public.refresh_product_metrics(text) from public, anon, authenticated;
revoke execute on function public.sync_profile_from_auth_user() from public, anon, authenticated;
revoke execute on function public.trg_refresh_metrics_from_orders() from public, anon, authenticated;
revoke execute on function public.trg_refresh_metrics_from_reviews() from public, anon, authenticated;

create or replace function public.generate_order_display_id()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.display_id is null or new.display_id = '' then
    new.display_id := 'PED-' || lpad(nextval('public.orders_display_id_seq')::text, 6, '0');
  end if;
  return new;
end;
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.set_updated_at_cart_items()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.sync_profile_from_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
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
revoke execute on function public.sync_profile_from_auth_user() from public, anon, authenticated;

alter table public.products enable row level security;
alter table public.profiles enable row level security;
alter table public.hero_config enable row level security;
alter table public.home_config enable row level security;
alter table public.editorial_sections enable row level security;
alter table public.categories enable row level security;
alter table public.orders enable row level security;
alter table public.cart_items enable row level security;
alter table public.product_reviews enable row level security;

drop policy if exists "products_public_read" on public.products;
drop policy if exists "products_admin_write" on public.products;
drop policy if exists "products_admin_insert" on public.products;
drop policy if exists "products_admin_update" on public.products;
drop policy if exists "products_admin_delete" on public.products;
create policy "products_public_read" on public.products for select to anon, authenticated using (true);
create policy "products_admin_insert" on public.products for insert to authenticated with check (private.is_admin());
create policy "products_admin_update" on public.products for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "products_admin_delete" on public.products for delete to authenticated using (private.is_admin());

drop policy if exists "categories_public_read" on public.categories;
drop policy if exists "categories_admin_write" on public.categories;
drop policy if exists "categories_admin_insert" on public.categories;
drop policy if exists "categories_admin_update" on public.categories;
drop policy if exists "categories_admin_delete" on public.categories;
create policy "categories_public_read" on public.categories for select to anon, authenticated using (true);
create policy "categories_admin_insert" on public.categories for insert to authenticated with check (private.is_admin());
create policy "categories_admin_update" on public.categories for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "categories_admin_delete" on public.categories for delete to authenticated using (private.is_admin());

drop policy if exists "hero_config_public_read" on public.hero_config;
drop policy if exists "hero_config_admin_write" on public.hero_config;
drop policy if exists "hero_config_admin_insert" on public.hero_config;
drop policy if exists "hero_config_admin_update" on public.hero_config;
drop policy if exists "hero_config_admin_delete" on public.hero_config;
create policy "hero_config_public_read" on public.hero_config for select to anon, authenticated using (true);
create policy "hero_config_admin_insert" on public.hero_config for insert to authenticated with check (private.is_admin());
create policy "hero_config_admin_update" on public.hero_config for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "hero_config_admin_delete" on public.hero_config for delete to authenticated using (private.is_admin());

drop policy if exists "Home config is public readable" on public.home_config;
drop policy if exists "Admins can insert home config" on public.home_config;
drop policy if exists "Admins can update home config" on public.home_config;
drop policy if exists "Admins can delete home config" on public.home_config;
drop policy if exists "home_config_public_read" on public.home_config;
drop policy if exists "home_config_admin_insert" on public.home_config;
drop policy if exists "home_config_admin_update" on public.home_config;
drop policy if exists "home_config_admin_delete" on public.home_config;
create policy "home_config_public_read" on public.home_config for select to anon, authenticated using (true);
create policy "home_config_admin_insert" on public.home_config for insert to authenticated with check (private.is_admin());
create policy "home_config_admin_update" on public.home_config for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "home_config_admin_delete" on public.home_config for delete to authenticated using (private.is_admin());

drop policy if exists "editorial_sections_public_read" on public.editorial_sections;
drop policy if exists "editorial_sections_admin_write" on public.editorial_sections;
drop policy if exists "editorial_sections_admin_insert" on public.editorial_sections;
drop policy if exists "editorial_sections_admin_update" on public.editorial_sections;
drop policy if exists "editorial_sections_admin_delete" on public.editorial_sections;
create policy "editorial_sections_public_read" on public.editorial_sections for select to anon, authenticated using (true);
create policy "editorial_sections_admin_insert" on public.editorial_sections for insert to authenticated with check (private.is_admin());
create policy "editorial_sections_admin_update" on public.editorial_sections for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "editorial_sections_admin_delete" on public.editorial_sections for delete to authenticated using (private.is_admin());

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
drop policy if exists "profiles_insert_own_or_admin" on public.profiles;
drop policy if exists "profiles_update_own_or_admin" on public.profiles;
drop policy if exists "profiles_delete_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles for select to authenticated using (id = (select auth.uid()) or private.is_admin());
create policy "profiles_insert_own_or_admin" on public.profiles for insert to authenticated with check (private.is_admin() or (id = (select auth.uid()) and role = 'Cliente' and status = 'Ativo'));
create policy "profiles_update_own_or_admin" on public.profiles for update to authenticated using (private.is_admin() or id = (select auth.uid())) with check (private.can_update_profile(id, role, status));
create policy "profiles_delete_admin" on public.profiles for delete to authenticated using (private.is_admin() and id <> (select auth.uid()));

drop policy if exists "orders_select_own" on public.orders;
drop policy if exists "orders_insert_own" on public.orders;
drop policy if exists "orders_update_own" on public.orders;
drop policy if exists "orders_select_own_or_admin" on public.orders;
drop policy if exists "orders_insert_own_or_admin" on public.orders;
drop policy if exists "orders_update_own_or_admin" on public.orders;
drop policy if exists "orders_delete_admin" on public.orders;
create policy "orders_select_own_or_admin" on public.orders for select to authenticated using (user_id = (select auth.uid()) or private.is_admin());
create policy "orders_insert_own_or_admin" on public.orders for insert to authenticated with check (user_id = (select auth.uid()) or private.is_admin());
create policy "orders_update_own_or_admin" on public.orders for update to authenticated using (user_id = (select auth.uid()) or private.is_admin()) with check (user_id = (select auth.uid()) or private.is_admin());
create policy "orders_delete_admin" on public.orders for delete to authenticated using (private.is_admin());

drop policy if exists "cart_items_select_own" on public.cart_items;
drop policy if exists "cart_items_insert_own" on public.cart_items;
drop policy if exists "cart_items_update_own" on public.cart_items;
drop policy if exists "cart_items_delete_own" on public.cart_items;
create policy "cart_items_select_own" on public.cart_items for select to authenticated using (user_id = (select auth.uid()));
create policy "cart_items_insert_own" on public.cart_items for insert to authenticated with check (user_id = (select auth.uid()));
create policy "cart_items_update_own" on public.cart_items for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "cart_items_delete_own" on public.cart_items for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "product_reviews_select_public" on public.product_reviews;
drop policy if exists "product_reviews_insert_authenticated_own" on public.product_reviews;
drop policy if exists "product_reviews_insert_own" on public.product_reviews;
drop policy if exists "product_reviews_update_own" on public.product_reviews;
drop policy if exists "product_reviews_delete_own" on public.product_reviews;
create policy "product_reviews_select_public" on public.product_reviews for select to anon, authenticated using (true);
create policy "product_reviews_insert_own" on public.product_reviews for insert to authenticated with check (user_id = (select auth.uid()));
create policy "product_reviews_update_own" on public.product_reviews for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "product_reviews_delete_own" on public.product_reviews for delete to authenticated using (user_id = (select auth.uid()) or private.is_admin());

drop policy if exists "Leitura pública de imagens" on storage.objects;
drop policy if exists "Permitir upload para todos" on storage.objects;
drop policy if exists "Permitir deleção para todos" on storage.objects;
drop policy if exists "storage_delete 1ifhysk_0" on storage.objects;
drop policy if exists "storage_insert 1ifhysk_0" on storage.objects;
drop policy if exists "storage_products_delete" on storage.objects;
drop policy if exists "storage_products_insert" on storage.objects;
drop policy if exists "storage_products_update" on storage.objects;
drop policy if exists "storage_update 1ifhysk_0" on storage.objects;
drop policy if exists "storage_products_public_read" on storage.objects;
drop policy if exists "storage_products_authenticated_insert" on storage.objects;
drop policy if exists "storage_products_admin_update" on storage.objects;
drop policy if exists "storage_products_admin_delete" on storage.objects;
create policy "storage_products_authenticated_insert" on storage.objects for insert to authenticated with check (bucket_id = 'products');
create policy "storage_products_admin_update" on storage.objects for update to authenticated using (bucket_id = 'products' and private.is_admin()) with check (bucket_id = 'products' and private.is_admin());
create policy "storage_products_admin_delete" on storage.objects for delete to authenticated using (bucket_id = 'products' and private.is_admin());

create index if not exists idx_cart_items_product_id on public.cart_items(product_id);

drop function if exists public.can_update_profile(uuid, text, text);
drop function if exists public.is_admin();
