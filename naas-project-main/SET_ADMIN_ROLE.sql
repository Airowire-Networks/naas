-- ================================================
-- Fix: Set user role to 'admin' in user_roles table
-- ================================================
-- Run this in Supabase Dashboard → SQL Editor

-- Step 1: Check current user_roles to find your user
SELECT 
  ur.id,
  ur.user_id,
  ur.role,
  p.email,
  p.full_name
FROM public.user_roles ur
JOIN public.profiles p ON p.id = ur.user_id
ORDER BY p.email;

-- Step 2: Update your specific user's role to 'admin'
-- REPLACE 'your-email@example.com' with your actual email address
UPDATE public.user_roles
SET role = 'admin'::public.app_role
WHERE user_id = (
  SELECT id FROM public.profiles WHERE email = 'your-email@example.com'
);

-- Step 3: If no row was updated (i.e. the user_roles row doesn't exist yet), INSERT it:
-- REPLACE 'your-email@example.com' with your actual email address
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role
FROM public.profiles
WHERE email = 'your-email@example.com'
ON CONFLICT (user_id, role) DO NOTHING;

-- Step 4: Verify the fix
SELECT 
  ur.role,
  p.email
FROM public.user_roles ur
JOIN public.profiles p ON p.id = ur.user_id
WHERE p.email = 'your-email@example.com';
