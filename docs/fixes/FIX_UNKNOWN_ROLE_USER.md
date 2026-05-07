# Fix Unknown Role "user" Warning ⚠️

## Issue
**Warning from useAuth.tsx:50:**
```
Unknown role "user" returned from user_roles table. Update the role to a valid value: 
admin, operations, finance, project_manager, engineering, vendors, isp, network, reports
```

## Root Cause
**Database-Frontend Mismatch:**
- **Frontend (rbac.ts)** expects 9 department roles: `admin`, `operations`, `finance`, `project_manager`, `engineering`, `vendors`, `isp`, `network`, `reports`
- **Database (Supabase enum)** currently has: `admin`, `manager`, `user`, `department`, `vendor`, `customer`, `isp-vendor`
- **Impact**: User records with role=`user` are invalid in the frontend's validation logic

## Solution

### Step 1: Immediate Fix (Temporary)
Run the SQL script to convert all `user` roles to `manager` (which exists in current enum):

**File:** `FIX_UNKNOWN_ROLE_USER.sql`

```sql
-- Update all "user" roles to "manager" (valid in current enum)
UPDATE public.user_roles 
SET role = 'manager'::public.app_role
WHERE role::text = 'user';
```

**How to apply:**
1. Open Supabase Dashboard: https://app.supabase.com
2. Go to SQL Editor
3. Copy & paste contents of `FIX_UNKNOWN_ROLE_USER.sql`
4. Click "Run"
5. Verify output shows records were updated

### Step 2: Permanent Fix (Full Enum Standardization)
Apply the migration to update the database enum to match frontend roles:

**File:** `supabase/migrations/20260224000005_fix_app_role_enum_for_rbac.sql`

**What it does:**
- Creates new `app_role` enum with all 9 frontend-expected roles
- Migrates existing data:
  - `admin` → `admin`
  - `manager` → `project_manager`
  - `user` → `engineering` (default user role)
  - `department` → `admin` (fallback)
  - `vendor` → `vendors`
  - `customer` → `vendors`
  - `isp-vendor` → `isp`
- Updates all dependent tables and functions

**How to apply:**
```bash
# Option A: Using Supabase CLI (if installed)
cd naas-project-main
supabase db push

# Option B: Manual via Dashboard
# 1. Go to Supabase Dashboard SQL Editor
# 2. Copy & paste contents of the migration file
# 3. Click "Run"
```

## Verification

After applying Step 1, the warning should disappear. After Step 2, the database will be fully aligned with the frontend RBAC system.

### Check current roles:
```sql
SELECT role, COUNT(*) as count 
FROM public.user_roles 
GROUP BY role 
ORDER BY role;
```

**Expected result after Step 1:**
- No `user` roles should exist
- `manager` count should increase

**Expected result after Step 2:**
- Enum should only have: admin, operations, finance, project_manager, engineering, vendors, isp, network, reports
- `manager` roles should be mapped to `project_manager`

## Timeline
- **Immediate**: Apply Step 1 to clear warning
- **This sprint**: Apply Step 2 for full standardization
- **Testing**: Verify all users can still log in and see their correct dashboard

## Files Created
1. `FIX_UNKNOWN_ROLE_USER.sql` - Immediate fix script
2. `supabase/migrations/20260224000005_fix_app_role_enum_for_rbac.sql` - Permanent migration
3. `FIX_UNKNOWN_ROLE_USER.md` - This documentation (guides/documentation)

## Related Code
- Frontend validation: `src/hooks/useAuth.tsx` line 48-50
- Role definitions: `src/lib/rbac.ts` line 31-33
- Supabase schema: `supabase/migrations/20251107140000_update_roles.sql`
