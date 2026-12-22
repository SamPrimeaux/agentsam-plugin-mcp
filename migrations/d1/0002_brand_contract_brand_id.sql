-- BrandContract revisions remain in the existing public_brand_contracts store.
-- Link each immutable revision to the canonical brands.id without introducing
-- another identity or contract table. Legacy workspace-only rows stay NULL.
ALTER TABLE public_brand_contracts ADD COLUMN brand_id TEXT;

CREATE INDEX IF NOT EXISTS idx_public_brand_contracts_brand
  ON public_brand_contracts(workspace_id, brand_id, updated_at DESC);
