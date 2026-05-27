ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS stock INT NOT NULL DEFAULT 0;

UPDATE public.products
SET stock = COALESCE(stock, 0)
WHERE stock IS NULL;
