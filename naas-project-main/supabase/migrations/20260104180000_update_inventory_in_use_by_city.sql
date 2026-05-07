-- Only update if city column exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'inventory'
      AND column_name = 'city'
  ) THEN

    UPDATE public.inventory
    SET in_use = true
    WHERE city IS NOT NULL
      AND city <> '';

  END IF;
END $$;

-- Add comment safely
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'inventory'
      AND column_name = 'in_use'
  ) THEN

    COMMENT ON COLUMN public.inventory.in_use
    IS 'Set to true when inventory is deployed in a city location';

  END IF;
END $$;