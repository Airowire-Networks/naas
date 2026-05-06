-- ========================================
-- Create RBAC system for local PostgreSQL
-- ========================================
-- Run this to set up the user_roles table and app_role enum

-- Step 1: Create the app_role enum type
CREATE TYPE public.app_role AS ENUM (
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

-- Step 2: Create the user_roles table
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  role public.app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 3: Create an index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);

-- Step 4: Get Django admin user and assign admin role
-- (This assumes Django created an auth_user with id=1 for the first user)
-- Uncomment and modify user_id as needed:
-- INSERT INTO public.user_roles (user_id, role) 
-- VALUES ('your-uuid-here', 'admin'::public.app_role)
-- ON CONFLICT (user_id) DO UPDATE SET role = 'admin'::public.app_role;

-- Step 5: Verify the setup
SELECT 'Setup Complete!' as status;
SELECT * FROM public.user_roles;
