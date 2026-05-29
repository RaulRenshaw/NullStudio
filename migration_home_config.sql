CREATE TABLE IF NOT EXISTS home_config (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  category_cards jsonb NOT NULL DEFAULT '[]'::jsonb,
  editorial_sections jsonb NOT NULL DEFAULT '[]'::jsonb,
  featured_product jsonb NOT NULL DEFAULT '{}'::jsonb,
  social_gallery jsonb NOT NULL DEFAULT '[]'::jsonb,
  product_gallery jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz DEFAULT now()
);

INSERT INTO home_config (id)
VALUES ('00000000-0000-0000-0000-000000000002')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE home_config
ADD COLUMN IF NOT EXISTS editorial_sections jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE home_config ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'home_config'
      AND policyname = 'Home config is public readable'
  ) THEN
    CREATE POLICY "Home config is public readable"
      ON home_config
      FOR SELECT
      USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'home_config'
      AND policyname = 'Admins can insert home config'
  ) THEN
    CREATE POLICY "Admins can insert home config"
      ON home_config
      FOR INSERT
      TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = (select auth.uid())
            AND profiles.role = 'Administrador'
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'home_config'
      AND policyname = 'Admins can update home config'
  ) THEN
    CREATE POLICY "Admins can update home config"
      ON home_config
      FOR UPDATE
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = (select auth.uid())
            AND profiles.role = 'Administrador'
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = (select auth.uid())
            AND profiles.role = 'Administrador'
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'home_config'
      AND policyname = 'Admins can delete home config'
  ) THEN
    CREATE POLICY "Admins can delete home config"
      ON home_config
      FOR DELETE
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = (select auth.uid())
            AND profiles.role = 'Administrador'
        )
      );
  END IF;
END $$;

GRANT SELECT ON home_config TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON home_config TO authenticated;
