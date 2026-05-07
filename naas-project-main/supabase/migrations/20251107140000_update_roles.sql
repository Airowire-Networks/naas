-- ===============================
-- CLEAN RBAC RESET (SAFE ORDER)
-- ===============================

-- Drop dependent tables first (avoid hidden leftovers)
DROP TABLE IF EXISTS public.role_permissions CASCADE;
DROP TABLE IF EXISTS public.permissions CASCADE;
DROP TABLE IF EXISTS public.user_roles CASCADE;

-- Drop and recreate enum
DROP TYPE IF EXISTS public.app_role CASCADE;

CREATE TYPE public.app_role AS ENUM (
  'admin',
  'manager',
  'user',
  'department'
);

-- ===============================
-- Core Tables
-- ===============================

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Profiles extensions (safe to keep IF NOT EXISTS here)
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS enabled boolean DEFAULT true;

ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS department text;

CREATE TABLE public.permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.role_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role public.app_role NOT NULL,
  permission_id uuid REFERENCES public.permissions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(role, permission_id)
);

ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

-- ===============================
-- Feature Access
-- ===============================

DROP TABLE IF EXISTS public.feature_access CASCADE;

CREATE TABLE public.feature_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feature_name text NOT NULL UNIQUE,
  enabled boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.feature_access ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_feature_access_updated_at
BEFORE UPDATE ON public.feature_access
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- ===============================
-- RBAC Functions (MUST come after tables)
-- ===============================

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

CREATE OR REPLACE FUNCTION public.has_permission(
  _user_id uuid,
  _permission text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.role_permissions rp ON ur.role = rp.role
    JOIN public.permissions p ON rp.permission_id = p.id
    WHERE ur.user_id = _user_id
      AND p.name = _permission
  );
$$;

-- ===============================
-- Seed Data
-- ===============================

INSERT INTO public.permissions (name, description) VALUES
  ('users.view', 'View users list'),
  ('users.create', 'Create new users'),
  ('users.edit', 'Edit user details'),
  ('users.delete', 'Delete users'),
  ('roles.assign', 'Assign roles to users'),
  ('features.manage', 'Enable/disable app features'),
  ('stores.view', 'View stores'),
  ('stores.create', 'Create stores'),
  ('stores.edit', 'Edit stores'),
  ('stores.delete', 'Delete stores'),
  ('inventory.view', 'View inventory'),
  ('inventory.create', 'Create inventory items'),
  ('inventory.edit', 'Edit inventory items'),
  ('inventory.delete', 'Delete inventory items');

INSERT INTO public.role_permissions (role, permission_id)
SELECT 'admin', id FROM public.permissions;

-- ===============================
-- RLS Policies (MUST be last)
-- ===============================

CREATE POLICY "Admins manage permissions"
ON public.permissions
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins manage role_permissions"
ON public.role_permissions
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users view own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins manage roles"
ON public.user_roles
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Everyone can view features"
ON public.feature_access
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Admins manage features"
ON public.feature_access
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));