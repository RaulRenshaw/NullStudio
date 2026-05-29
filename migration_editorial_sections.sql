CREATE TABLE IF NOT EXISTS editorial_sections (
  id text PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL,
  cta_text text NOT NULL,
  cta_link text NOT NULL DEFAULT '/catalog',
  image text NOT NULL,
  display_order integer NOT NULL DEFAULT 1,
  size text NOT NULL DEFAULT 'medium'
    CHECK (size IN ('large', 'medium', 'small')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'editorial_sections'
      AND column_name = 'id'
      AND data_type = 'uuid'
  ) THEN
    ALTER TABLE editorial_sections
      ALTER COLUMN id DROP DEFAULT;
    ALTER TABLE editorial_sections
      ALTER COLUMN id TYPE text USING id::text;
  END IF;
END $$;

ALTER TABLE home_config
ADD COLUMN IF NOT EXISTS editorial_sections jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE editorial_sections ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'editorial_sections'
      AND policyname = 'Editorial sections are public readable'
  ) THEN
    CREATE POLICY "Editorial sections are public readable"
      ON editorial_sections
      FOR SELECT
      USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'editorial_sections'
      AND policyname = 'Admins can insert editorial sections'
  ) THEN
    CREATE POLICY "Admins can insert editorial sections"
      ON editorial_sections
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
      AND tablename = 'editorial_sections'
      AND policyname = 'Admins can update editorial sections'
  ) THEN
    CREATE POLICY "Admins can update editorial sections"
      ON editorial_sections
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
      AND tablename = 'editorial_sections'
      AND policyname = 'Admins can delete editorial sections'
  ) THEN
    CREATE POLICY "Admins can delete editorial sections"
      ON editorial_sections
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

GRANT SELECT ON editorial_sections TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON editorial_sections TO authenticated;

INSERT INTO storage.buckets (id, name, public)
VALUES ('products', 'products', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Authenticated upload products bucket'
  ) THEN
    CREATE POLICY "Authenticated upload products bucket"
      ON storage.objects
      FOR INSERT
      TO authenticated
      WITH CHECK (bucket_id = 'products');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Authenticated update products bucket'
  ) THEN
    CREATE POLICY "Authenticated update products bucket"
      ON storage.objects
      FOR UPDATE
      TO authenticated
      USING (bucket_id = 'products')
      WITH CHECK (bucket_id = 'products');
  END IF;
END $$;
