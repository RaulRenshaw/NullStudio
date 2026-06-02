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
CREATE POLICY "Permitir leitura pública de categorias" ON public.categories FOR SELECT USING (true);
DROP POLICY IF EXISTS "Permitir modificações por todos (Console/Admin)" ON public.categories;
CREATE POLICY "Permitir modificações por todos (Console/Admin)" ON public.categories FOR ALL USING (true) WITH CHECK (true);


-- 2. PRODUCTS TABLE
-- Supports both camelCase and snake_case properties to ensure 100% code mapping compatibility
CREATE TABLE IF NOT EXISTS public.products (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE,
    name TEXT NOT NULL,
    brand TEXT,
    sku TEXT,
    gtin TEXT,
    ean TEXT,
    seo_title TEXT,
    seo_description TEXT,
    category TEXT NOT NULL,
    price NUMERIC NOT NULL,`r`n    stock INT NOT NULL DEFAULT 0,
    original_price NUMERIC,
    "originalPrice" NUMERIC,
    discount TEXT,
    subtitle TEXT,
    tag TEXT,
    rating NUMERIC DEFAULT 5.0,
    reviews_count INT DEFAULT 0,
    "reviewsCount" INT DEFAULT 0,
    description TEXT NOT NULL,
    image TEXT NOT NULL,
    gallery JSONB,
    specs JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.products
    ADD COLUMN IF NOT EXISTS slug TEXT,
    ADD COLUMN IF NOT EXISTS brand TEXT,
    ADD COLUMN IF NOT EXISTS sku TEXT,
    ADD COLUMN IF NOT EXISTS gtin TEXT,
    ADD COLUMN IF NOT EXISTS ean TEXT,
    ADD COLUMN IF NOT EXISTS seo_title TEXT,
    ADD COLUMN IF NOT EXISTS seo_description TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_products_slug_unique ON public.products(slug) WHERE slug IS NOT NULL;

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir leitura pública de produtos" ON public.products;
CREATE POLICY "Permitir leitura pública de produtos" ON public.products FOR SELECT USING (true);
DROP POLICY IF EXISTS "Permitir modificações por todos no catálogo" ON public.products;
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
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir leitura pública de usuários" ON public.users;
CREATE POLICY "Permitir leitura pública de usuários" ON public.users FOR SELECT USING (true);
DROP POLICY IF EXISTS "Permitir modificações por todos na autenticação" ON public.users;
CREATE POLICY "Permitir modificações por todos na autenticação" ON public.users FOR ALL USING (true) WITH CHECK (true);


-- 4. BUCKET DE IMAGENS DO STORAGE (SUPABASE STORAGE)
-- Creates the public storage bucket "products" for media attachments.
INSERT INTO storage.buckets (id, name, public)
VALUES ('products', 'products', true)
ON CONFLICT (id) DO NOTHING;

-- Storage Security Policies for "products"
DROP POLICY IF EXISTS "Leitura pública de imagens" ON storage.objects;
CREATE POLICY "Leitura pública de imagens"
ON storage.objects FOR SELECT
USING (bucket_id = 'products');

DROP POLICY IF EXISTS "Permitir upload para todos" ON storage.objects;
CREATE POLICY "Permitir upload para todos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'products');

DROP POLICY IF EXISTS "Permitir deleção para todos" ON storage.objects;
CREATE POLICY "Permitir deleção para todos"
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
INSERT INTO public.users (id, name, email, role, status, password) VALUES
('usr-admin-seed', 'Raul Renshaw', 'raulrenshaw@gmail.com', 'Administrador', 'Ativo', 'admin')
ON CONFLICT (id) DO NOTHING;


-- 7. ORDERS TABLE
-- Supports both camelCase and snake_case column layout for absolute bulletproof compatibility
CREATE TABLE IF NOT EXISTS public.orders (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    items JSONB NOT NULL,
    subtotal NUMERIC NOT NULL,
    "grandTotal" NUMERIC,
    grand_total NUMERIC,
    status TEXT NOT NULL,
    "userId" TEXT,
    user_id TEXT,
    "userEmail" TEXT,
    user_email TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir leitura pública de pedidos" ON public.orders;
CREATE POLICY "Permitir leitura pública de pedidos" ON public.orders FOR SELECT USING (true);
DROP POLICY IF EXISTS "Permitir modificações por todos em pedidos" ON public.orders;
CREATE POLICY "Permitir modificações por todos em pedidos" ON public.orders FOR ALL USING (true) WITH CHECK (true);



-- =========================================================================
-- PERFORMANCE OPTIMIZATION INDEXES
-- Adicionados para eliminar seq scans e queries N+1
-- =========================================================================

-- Products: filtros mais comuns no catálogo
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category);
CREATE INDEX IF NOT EXISTS idx_products_price ON public.products(price);
CREATE INDEX IF NOT EXISTS idx_products_rating ON public.products(rating DESC);
-- Índice composto para filtros combinados (categoria + preço) — uso frequente
CREATE INDEX IF NOT EXISTS idx_products_category_price ON public.products(category, price);

-- Orders: buscas por usuário são o padrão mais comum no histórico
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_email ON public.orders(user_email);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);

-- Users: busca por email é crítica no login
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);

-- Categories: já indexado por PK, slug é útil para URL routing
CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.categories(slug);

-- Adicionar colunas de profile faltantes na tabela users (se não existirem)
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS address TEXT;

