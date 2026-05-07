-- ========================================
-- Fix Invalid User Roles in PostgreSQL
-- ========================================
-- Run this script in pgAdmin or psql

-- Step 1: Check current invalid roles
SELECT 'Step 1: Checking for invalid roles' as step;
SELECT user_id, role FROM public.user_roles WHERE role::text = 'user' LIMIT 20;

-- Step 2: Show all current roles before fix
SELECT 'Step 2: Current role distribution (before)' as step;
SELECT role, COUNT(*) as count FROM public.user_roles GROUP BY role ORDER BY role;

-- Step 3: Update invalid 'user' roles to 'admin'
-- (Change 'admin' to another role if preferred: operations, finance, project_manager, engineering, vendors, isp, network, reports)
SELECT 'Step 3: Updating user roles to admin' as step;
UPDATE public.user_roles 
SET role = 'admin'::public.app_role
WHERE role::text = 'user';

-- Step 4: Show confirmation
SELECT 'Step 4: Rows updated' as result, ROW_COUNT() as count;

-- Step 5: Show final role distribution (after fix)
SELECT 'Step 5: Final role distribution (after)' as step;
SELECT role, COUNT(*) as count FROM public.user_roles GROUP BY role ORDER BY role;

-- Step 6: Verify no more invalid roles
SELECT 'Step 6: Verify fix - should be empty' as step;
SELECT COUNT(*) as invalid_user_roles FROM public.user_roles WHERE role::text = 'user';
