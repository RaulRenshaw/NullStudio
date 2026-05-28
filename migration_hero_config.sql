CREATE TABLE IF NOT EXISTS hero_config (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  bg_type text NOT NULL DEFAULT 'color'
    CHECK (bg_type IN ('image','color')),
  bg_value text NOT NULL DEFAULT '#1832d4',
  product_id text,
  product_name text,
  product_url text NOT NULL,
  product_image_url text,
  product_images jsonb DEFAULT '[]'::jsonb,
  headline text NOT NULL DEFAULT 'Don''t sweat it',
  subtext text,
  cta_label text DEFAULT 'Shop now',
  cta_secondary_label text DEFAULT 'Learn more',
  text_color text NOT NULL DEFAULT '#ffffff',
  cta_bg_color text NOT NULL DEFAULT '#ffffff',
  cta_text_color text NOT NULL DEFAULT '#000000',
  cta_secondary_bg_color text NOT NULL DEFAULT 'transparent',
  cta_secondary_text_color text NOT NULL DEFAULT '#ffffff',
  updated_at timestamptz DEFAULT now()
);

INSERT INTO hero_config (id, product_url)
VALUES ('00000000-0000-0000-0000-000000000001', '/')
ON CONFLICT (id) DO NOTHING;
