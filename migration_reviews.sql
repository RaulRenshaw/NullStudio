create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  text text not null,
  created_at timestamptz not null default now()
);

alter table public.product_reviews enable row level security;

drop policy if exists "product_reviews_select_public" on public.product_reviews;
create policy "product_reviews_select_public"
  on public.product_reviews
  for select
  using (true);

drop policy if exists "product_reviews_insert_authenticated" on public.product_reviews;
create policy "product_reviews_insert_authenticated"
  on public.product_reviews
  for insert
  to authenticated
  with check (auth.uid() = user_id);
