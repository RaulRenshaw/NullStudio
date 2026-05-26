-- Adiciona coluna display_id na tabela orders
-- Execute no SQL Editor do Supabase (https://database.new)

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS display_id TEXT;

-- Popula display_id para pedidos existentes que não têm
UPDATE orders
  SET display_id = 'PED-' || FLOOR(10000 + RANDOM() * 90000)::TEXT
  WHERE display_id IS NULL;
