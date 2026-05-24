-- =========================================================================
-- SYSTEM MIGRATION: ELECTRO.PRO SYSTEM INFRASTRUCTURE
-- =========================================================================
-- Run this entire script in your Supabase SQL Editor (https://supabase.com)
-- to create the necessary tables, configure constraints, and bootstrap storage.
-- =========================================================================

-- 1. CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS public.categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS) optionally, or allow full read/write for local console
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir leitura pública de categorias" ON public.categories;
DROP POLICY IF EXISTS "Permitir modificações por todos (Console/Admin)" ON public.categories;
CREATE POLICY "Permitir leitura pública de categorias" ON public.categories FOR SELECT USING (true);
CREATE POLICY "Permitir modificações por todos (Console/Admin)" ON public.categories FOR ALL USING (true) WITH CHECK (true);


-- 2. PRODUCTS TABLE
-- Uses snake_case column names only for consistency
CREATE TABLE IF NOT EXISTS public.products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price NUMERIC NOT NULL,
    original_price NUMERIC,
    discount TEXT,
    subtitle TEXT,
    tag TEXT,
    rating NUMERIC DEFAULT 5.0,
    reviews_count INT DEFAULT 0,
    description TEXT NOT NULL,
    image TEXT NOT NULL,
    gallery JSONB,
    specs JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir leitura pública de produtos" ON public.products;
DROP POLICY IF EXISTS "Permitir modificações por todos no catálogo" ON public.products;
CREATE POLICY "Permitir leitura pública de produtos" ON public.products FOR SELECT USING (true);
CREATE POLICY "Permitir modificações por todos no catálogo" ON public.products FOR ALL USING (true) WITH CHECK (true);


-- 3. USERS TABLE
-- Tracks registered customers and administrator privilege levels
CREATE TABLE IF NOT EXISTS public.users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT DEFAULT 'Cliente' NOT NULL,
    status TEXT DEFAULT 'Ativo' NOT NULL,
    avatar TEXT,
    password TEXT NOT NULL,
    phone TEXT,
    address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Ensure new columns exist if the table was created previously without them
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS address TEXT;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir leitura pública de usuários" ON public.users;
DROP POLICY IF EXISTS "Permitir modificações por todos na autenticação" ON public.users;
CREATE POLICY "Permitir leitura pública de usuários" ON public.users FOR SELECT USING (true);
CREATE POLICY "Permitir modificações por todos na autenticação" ON public.users FOR ALL USING (true) WITH CHECK (true);


-- 4. ORDERS TABLE
CREATE TABLE IF NOT EXISTS public.orders (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    status TEXT DEFAULT 'Confirmado' NOT NULL,
    subtotal NUMERIC NOT NULL,
    grand_total NUMERIC NOT NULL,
    user_id TEXT,
    user_email TEXT,
    items JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir leitura pública de pedidos" ON public.orders;
DROP POLICY IF EXISTS "Permitir modificações em pedidos" ON public.orders;
CREATE POLICY "Permitir leitura pública de pedidos" ON public.orders FOR SELECT USING (true);
CREATE POLICY "Permitir modificações em pedidos" ON public.orders FOR ALL USING (true) WITH CHECK (true);


-- 5. BUCKET DE IMAGENS DO STORAGE (SUPABASE STORAGE)
-- Cria o bucket público "products" para imagens dos produtos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'products',
  'products',
  true,
  52428800, -- 50MB
  ARRAY['image/jpeg','image/jpg','image/png','image/webp','image/gif','image/svg+xml']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 52428800;

-- Remove políticas antigas se existirem (evita conflito)
DROP POLICY IF EXISTS "Leitura pública de imagens" ON storage.objects;
DROP POLICY IF EXISTS "Permitir upload para todos" ON storage.objects;
DROP POLICY IF EXISTS "Permitir deleção para todos" ON storage.objects;
DROP POLICY IF EXISTS "Permitir atualização para todos" ON storage.objects;
DROP POLICY IF EXISTS "storage_products_select" ON storage.objects;
DROP POLICY IF EXISTS "storage_products_insert" ON storage.objects;
DROP POLICY IF EXISTS "storage_products_update" ON storage.objects;
DROP POLICY IF EXISTS "storage_products_delete" ON storage.objects;

-- Cria políticas novas cobrindo SELECT, INSERT, UPDATE e DELETE
CREATE POLICY "storage_products_select"
ON storage.objects FOR SELECT
USING (bucket_id = 'products');

CREATE POLICY "storage_products_insert"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'products');

CREATE POLICY "storage_products_update"
ON storage.objects FOR UPDATE
USING (bucket_id = 'products')
WITH CHECK (bucket_id = 'products');

CREATE POLICY "storage_products_delete"
ON storage.objects FOR DELETE
USING (bucket_id = 'products');


-- 5. SEED INITIAL BASE CATEGORIES (OPTIONAL)
INSERT INTO public.categories (id, name, slug) VALUES
('1', 'Computadores', 'computadores'),
('2', 'Celulares', 'celulares'),
('3', 'Áudio', 'audio'),
('4', 'Gaming', 'gaming')
ON CONFLICT (id) DO NOTHING;

-- 6. SEED EXEMPLO DE USUÁRIO ADMINISTRADOR (COMO SOLICITADO NO TO-DO)
-- Este usuário administrador pode fazer login com e-mail 'raulrenshaw@gmail.com' e senha 'admin' (ou a senha que desejar)
INSERT INTO public.users (id, name, email, role, status, password, phone, address) VALUES
('usr-admin-seed', 'Raul Renshaw', 'raulrenshaw@gmail.com', 'Administrador', 'Ativo', 'admin', '(11) 99999-9999', 'Rua das Flores, 123, Apto 42, Centro, São Paulo - SP, 01001-000')
ON CONFLICT (id) DO UPDATE SET 
  phone = EXCLUDED.phone,
  address = EXCLUDED.address;



-- =========================================================================
-- DIAGNÓSTICO: execute se o upload de imagens continuar falhando
-- =========================================================================
-- Este bloco força o bucket a ser público e recria as políticas do storage.
-- Cole apenas esta parte no SQL Editor se as tabelas já existirem.

UPDATE storage.buckets
SET public = true
WHERE id = 'products';

-- Garante que RLS está habilitado no storage.objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
