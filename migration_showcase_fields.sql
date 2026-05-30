alter table public.products
  add column if not exists hover_video_url text,
  add column if not exists mobile_image_url text,
  add column if not exists showcase_subtitle text,
  add column if not exists showcase_badge text,
  add column if not exists showcase_accent text,
  add column if not exists featured_order integer,
  add column if not exists is_featured boolean not null default false;

create index if not exists products_featured_order_idx
  on public.products (is_featured, featured_order nulls last);
