-- Run this in Supabase SQL Editor to update vendor permissions
-- This adds /vendors/overview and /vendors/board to all roles

UPDATE api_rolepermission 
SET permissions = jsonb_set(
  permissions, 
  '{-1}', 
  to_jsonb('/vendors/overview'::text)
) 
WHERE role = 'admin' AND NOT permissions::text LIKE '%/vendors/overview%';

UPDATE api_rolepermission 
SET permissions = jsonb_set(
  permissions, 
  '{-1}', 
  to_jsonb('/vendors/board'::text)
) 
WHERE role = 'admin' AND NOT permissions::text LIKE '%/vendors/board%';

-- For vendors role
UPDATE api_rolepermission 
SET permissions = jsonb_set(
  permissions, 
  '{-1}', 
  to_jsonb('/vendors/overview'::text)
) 
WHERE role = 'vendors' AND NOT permissions::text LIKE '%/vendors/overview%';

UPDATE api_rolepermission 
SET permissions = jsonb_set(
  permissions, 
  '{-1}', 
  to_jsonb('/vendors/board'::text)
) 
WHERE role = 'vendors' AND NOT permissions::text LIKE '%/vendors/board%';

-- Verify the update
SELECT role, permissions FROM api_rolepermission WHERE role IN ('admin', 'vendors');
