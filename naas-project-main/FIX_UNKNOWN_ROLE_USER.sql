-- ===============================
-- IMMEDIATE FIX: Update role "user" to valid enum value
-- ===============================
-- This script directly fixes the warning about unknown role "user"
-- 
-- ISSUE: The frontend (useAuth.tsx:50) expects roles like 'engineering', 'operations', etc.
-- But the current database enum has: admin, manager, user, department, vendor, customer, isp-vendor
-- 
-- SOLUTION STEPS:
-- 1. First run: UPDATE user_roles SET role = 'manager' WHERE role = 'user';
-- 2. Then apply: supabase/migrations/20260224000005_fix_app_role_enum_for_rbac.sql
--    This will create the proper enum with all 9 roles and map manager -> project_manager
-- 
-- For now, converting 'user' to 'manager' (which exists in current enum)

-- Step 1: Check current state
SELECT 'Step 1: Checking current state' as step;
SELECT COUNT(*) as total_user_roles_records FROM public.user_roles;
SELECT role, COUNT(*) as count 
FROM public.user_roles 
GROUP BY role 
ORDER BY role;

-- Step 2: Check for records with role='user'
SELECT 'Step 2: Records with role=user (before update)' as step;
SELECT user_id, role 
FROM public.user_roles 
WHERE role::text = 'user'
LIMIT 10;

-- Step 3: Update "user" roles to "manager" (valid in current enum)
SELECT 'Step 3: Updating user roles to manager' as step;
UPDATE public.user_roles 
SET role = 'manager'::public.app_role
WHERE role::text = 'user';

SELECT 'Updated count:' as info, COUNT(*) as rows_updated FROM public.user_roles WHERE role::text = 'manager';

-- Step 4: Verify the fix
SELECT 'Step 4: Final state (after update)' as step;
SELECT role, COUNT(*) as count 
FROM public.user_roles 
GROUP BY role 
ORDER BY role;

SELECT 'Step 5: Next steps' as next_steps;
SELECT 'Apply migration 20260224000005_fix_app_role_enum_for_rbac.sql to complete the role standardization' as info;
