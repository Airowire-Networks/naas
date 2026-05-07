-- ===============================
-- Fix app_role enum to match frontend RBAC roles
-- ===============================
-- The frontend expects 9 department roles: admin, operations, finance, project_manager,
-- engineering, vendors, isp, network, reports
-- 
-- Current enum has: admin, manager, user, department, vendor, customer, isp-vendor
-- This migration updates it to use the correct department-based roles.

-- Step 1: Create a new enum type with all correct roles
-- (We can't modify enums directly in PostgreSQL, so we need to create a new type)
CREATE TYPE public.app_role_new AS ENUM (
  'admin',
  'operations',
  'finance',
  'project_manager',
  'engineering',
  'vendors',
  'isp',
  'network',
  'reports'
);

-- Step 2: Migrate existing data
-- First, update the user_roles table to use new enum values
-- Map old roles to new roles:
-- - 'admin' -> 'admin'
-- - 'manager' -> 'project_manager'
-- - 'user' -> 'engineering' (default for regular users)
-- - 'department' -> 'admin' (fallback)
-- - 'vendor' -> 'vendors'
-- - 'customer' -> 'vendors'
-- - 'isp-vendor' -> 'isp'

-- Create a temporary table to hold migrated data
CREATE TABLE public.user_roles_new (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role_new NOT NULL,
  UNIQUE (user_id, role)
);

-- Migrate data from old to new table
INSERT INTO public.user_roles_new (id, user_id, role)
SELECT 
  id,
  user_id,
  CASE 
    WHEN role::text = 'admin' THEN 'admin'::public.app_role_new
    WHEN role::text = 'manager' THEN 'project_manager'::public.app_role_new
    WHEN role::text = 'user' THEN 'engineering'::public.app_role_new
    WHEN role::text = 'department' THEN 'admin'::public.app_role_new
    WHEN role::text = 'vendor' THEN 'vendors'::public.app_role_new
    WHEN role::text = 'customer' THEN 'vendors'::public.app_role_new
    WHEN role::text = 'isp-vendor' THEN 'isp'::public.app_role_new
    ELSE 'engineering'::public.app_role_new
  END as role
FROM public.user_roles;

-- Step 3: Drop old tables and recreate with new enum
DROP TABLE public.user_roles CASCADE;
DROP TYPE public.app_role CASCADE;

-- Rename new enum to replace old one
ALTER TYPE public.app_role_new RENAME TO app_role;

-- Rename new table to replace old one
ALTER TABLE public.user_roles_new RENAME TO user_roles;

-- Step 4: Re-enable RLS
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Step 5: Recreate functions that depend on the enum
-- (These should reference the updated app_role enum)

-- Check if has_role function exists and recreate it
CREATE OR REPLACE FUNCTION public.has_role(
  _user_id uuid,
  _role public.app_role
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  );
$$;

-- Update RolePermission table if it exists
-- First check and update any existing role_permissions
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'role_permissions') THEN
    -- Drop old role_permissions table as it references old app_role enum
    DROP TABLE IF EXISTS public.role_permissions CASCADE;
    
    -- Recreate with new enum
    CREATE TABLE public.role_permissions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      role public.app_role NOT NULL,
      permission_id uuid REFERENCES public.permissions(id) ON DELETE CASCADE,
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE(role, permission_id)
    );
    
    ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

-- Add comment explaining the roles
COMMENT ON TYPE public.app_role IS 'Department-based user roles: admin (all access), operations, finance, project_manager, engineering, vendors, isp, network, reports';
