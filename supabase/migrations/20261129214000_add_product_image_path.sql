-- Guarda o caminho da foto no bucket privado company-documents.
-- O Storage já possui políticas por empresa (pasta raiz = company_id).
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS image_path text;

COMMENT ON COLUMN public.products.image_path IS
  'Caminho da foto do produto no bucket privado company-documents; não armazenar URL assinada.';
