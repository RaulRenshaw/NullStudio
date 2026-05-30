ALTER TABLE hero_config
ADD COLUMN IF NOT EXISTS hero_items jsonb NOT NULL DEFAULT '[]'::jsonb;
