-- Add details fields to site_assignments for engineering completion
ALTER TABLE public.site_assignments
  ADD COLUMN IF NOT EXISTS aps_needed integer,
  ADD COLUMN IF NOT EXISTS remarks text,
  ADD COLUMN IF NOT EXISTS completed_at timestamptz;

-- Ensure aps_needed is non-negative (Postgres-safe way)
ALTER TABLE public.site_assignments
  DROP CONSTRAINT IF EXISTS chk_site_assignments_aps_needed_nonneg;

ALTER TABLE public.site_assignments
  ADD CONSTRAINT chk_site_assignments_aps_needed_nonneg
  CHECK (aps_needed IS NULL OR aps_needed >= 0);

-- Backfill existing records
UPDATE public.site_assignments
SET aps_needed = 0,
    remarks = '',
    completed_at = NULL
WHERE aps_needed IS NULL;