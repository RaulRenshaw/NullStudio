ALTER TABLE hero_config ADD COLUMN IF NOT EXISTS cta_secondary_label text DEFAULT 'Learn more';
ALTER TABLE hero_config ADD COLUMN IF NOT EXISTS text_color text NOT NULL DEFAULT '#ffffff';
ALTER TABLE hero_config ADD COLUMN IF NOT EXISTS cta_bg_color text NOT NULL DEFAULT '#ffffff';
ALTER TABLE hero_config ADD COLUMN IF NOT EXISTS cta_text_color text NOT NULL DEFAULT '#000000';
ALTER TABLE hero_config ADD COLUMN IF NOT EXISTS cta_secondary_bg_color text NOT NULL DEFAULT 'transparent';
ALTER TABLE hero_config ADD COLUMN IF NOT EXISTS cta_secondary_text_color text NOT NULL DEFAULT '#ffffff';
