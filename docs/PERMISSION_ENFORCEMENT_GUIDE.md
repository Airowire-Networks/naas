# Permission Enforcement Implementation Guide

**Status**: ✅ Complete Implementation (Migration Required to Activate)

## Overview

Full permission enforcement system has been implemented across all roles. Permissions are now:
- ✅ Persisted to backend database
- ✅ Returned on login and fetched on page load
- ✅ Used to filter sidebar menu items in real-time
- ✅ Enforced at route level to prevent direct URL access
- ✅ Configurable per-role through the Roles Management UI

## Architecture

### Backend Changes

#### 1. New Database Model: RolePermission
**File**: `backend/api/models.py`

```python
class RolePermission(models.Model):
    role = CharField(20, unique=True, primary_key=True)
    permissions = JSONField(default=list)  # List of permitted URL paths
    created_at = DateTimeField(auto_now_add=True)
    updated_at = DateTimeField(auto_now=True)
```

**Migration Required**:
```bash
python manage.py makemigrations
python manage.py migrate
```

#### 2. Helper Function: get_role_permissions()
**File**: `backend/api/views.py`

Returns permissions for any role:
- Checks `RolePermission` table first
- Falls back to `DEFAULT_ROLE_PERMISSIONS` if not customized
- Used by all auth endpoints

#### 3. Updated API Endpoints
**File**: `backend/api/views.py`

**POST /api/auth/login/** → Response now includes:
```json
{
  "token": "...",
  "user": { "id", "email", "user_type", ... },
  "permissions": ["/dashboard", "/documents", "/stores", ...]
}
```

**POST /api/auth/signup/** → Response now includes:
```json
{
  "token": "...",
  "user": { ... },
  "permissions": [...]
}
```

**GET /api/users/me/** → Response now includes:
```json
{
  "id": "...",
  "email": "...",
  "user_type": "...",
  "permissions": ["/dashboard", "/documents", ...]
}
```

**GET /api/roles/permissions/** → Returns all roles' permissions:
```json
{
  "admin": ["/dashboard", "/users", "/roles", ...],
  "operations": ["/dashboard", "/stores", "/inventory", ...],
  "finance": ["/dashboard", "/subscriptions", ...],
  ...
}
```

**PATCH /api/roles/permissions/** → Save permissions:
```json
Request:
{
  "operations": ["/dashboard", "/documents", "/stores"]
}

Response:
{
  "message": "Permissions updated successfully",
  "saved": {
    "operations": ["/dashboard", "/documents", "/stores"]
  },
  "errors": null
}
```

### Frontend Changes

#### 1. Enhanced useAuth Hook
**File**: `src/hooks/useAuth.tsx`

```typescript
export function useAuth() {
  // ... existing code ...
  
  const permissions: string[] = user?.permissions ?? [];
  
  return { user, loading, signOut, userType, permissions };
}
```

**Key Features**:
- Extracts permissions from login response
- Stores in localStorage as `userPermissions` for offline support
- Returns permissions alongside userType
- Syncs permissions on auth check via `/api/users/me/`

#### 2. Auth Page Integration
**File**: `src/pages/Auth.tsx`

After successful login (via both routes):
- Stores token to localStorage
- Stores user_type to localStorage
- **NEW**: Stores permissions to localStorage

#### 3. Roles Permission UI - Backend Integration
**Files**: 
- `src/pages/Roles.tsx`
- `src/pages/RolesManagement.tsx`

**Changes**:
- `openPermissionsModal()` → Loads from `/api/roles/permissions/` GET
- `savePermissions()` → Calls `/api/roles/permissions/` PATCH to backend
- Modal notice updated: "Dynamic permission enforcement enabled"
- No more localStorage permission keys

#### 4. Sidebar Filtering - Auth Context Integration
**File**: `src/components/AppSidebar.tsx`

```typescript
const getPermittedUrls = (): string[] => {
  // If auth context has permissions, use those
  if (permissions && permissions.length > 0) {
    return permissions;
  }
  // Fallback to role defaults if auth doesn't provide yet
  return DEFAULT_ROLE_PERMISSIONS[userType ?? ''] ?? [];
};
```

**Behavior**:
- Filters sidebar menu items based on authenticated user's permissions
- Updates in real-time when permissions change for a role
- Falls back to role defaults if permissions unavailable
- No localStorage dependency

#### 5. Route Protection - Permission Enforcement
**File**: `src/components/ProtectedRoute.tsx`

Enhanced checks (in order):
1. User authenticated? → Redirect to /auth if not
2. Role allows this route? → Check via existing `canAccessRoute()`
3. **NEW**: Permissions allow this route? → Check if route in permission array
4. Is this an admin-only page? → Verify admin role
5. Otherwise → Render page

**Key Security Fix**: Users can't bypass permissions by directly accessing URLs

## How It Works

### Scenario 1: Admin Configures Permissions
1. Admin logs in with role `admin`
2. Navigates to `/roles`
3. Clicks lock icon on `operations` role
4. Modal loads: Fetches current permissions from GET `/api/roles/permissions/`
5. Admin unchecks `/labelling` permission
6. Clicks "Save Permissions"
7. Frontend PATCHES `/api/roles/permissions/` with `{"operations": [...]}`
8. Backend saves to `RolePermission` table

### Scenario 2: Operations User Logs In After Permission Change
1. User with role `operations` logs in
2. Backend returns current permissions from GET `/api/auth/login/`
3. Frontend stores in localStorage and auth context
4. User navigates to Dashboard
5. Sidebar renders with operating permissions (no `/labelling`)
6. If user tries `/labelling`, ProtectedRoute checks permissions and redirects to `/access-denied`

### Scenario 3: Permission Not Configured
1. Role exists but no RolePermission entry in DB
2. Backend's `get_role_permissions()` returns DEFAULT_ROLE_PERMISSIONS[role]
3. User gets default access for their role
4. Once admin configures permissions, those override the defaults

## Default Permissions Per Role

All defaults defined in `DEFAULT_ROLE_PERMISSIONS` in `backend/api/views.py`:

| Role | Default Permissions |
|------|-------------------|
| `admin` | All pages including `/users`, `/roles` |
| `operations` | `/dashboard`, `/documents`, `/stores`, `/inventory`, `/delivery`, `/labelling` |
| `finance` | `/dashboard`, `/documents`, `/subscriptions`, `/invoices` |
| `project_manager` | `/dashboard`, `/documents`, `/project-manager`, `/engineering/*` |
| `engineering` | `/dashboard`, `/documents`, `/engineering/my-heatmaps`, `/engineering/device-configurations` |
| `vendors` | `/dashboard`, `/documents`, `/vendors` |
| `isp` | `/dashboard`, `/documents`, `/isp-management` |
| `network` | `/dashboard`, `/documents`, `/network-operations` |
| `reports` | `/dashboard`, `/documents`, `/reports` |

## Activation Steps

### Step 1: Run Database Migrations
```bash
cd backend
python manage.py makemigrations
python manage.py migrate
```

This creates the `api_rolepermission` table.

### Step 2: Restart Backend Server
```bash
python manage.py runserver
```

### Step 3: Restart Frontend Dev Server
```bash
npm run dev
```

### Step 4: Test the System

**Test 1: Login and Check Permissions**
1. Login with any role
2. Check browser console: Permissions should be logged
3. Check localStorage: `userPermissions` key should exist

**Test 2: Test Sidebar Filtering**
1. Login as `operations` role
2. Sidebar should show only operations-related items
3. Compare to admin sidebar (should have more items)

**Test 3: Test Route Protection**
1. Login as `operations` role
2. Try accessing `/subscriptions` directly (finance-only page)
3. Should redirect to `/access-denied`

**Test 4: Modify Permissions**
1. Login as `admin`
2. Go to `/roles`
3. Click lock icon on any role
4. Uncheck a permission
5. Click "Save Permissions"
6. Should persist to backend
7. Login as that role again
8. Verify sidebar reflects the removed permission

## Backward Compatibility

✅ **Fully Backward Compatible**

- Existing role-based routing still works
- Permissions are layered on top, not replacing roles
- Default permissions fallback ensures no loss of access
- No breaking changes to existing APIs

## Security Notes

1. **Backend Trust**: All permission enforcement ultimately depends on backend
2. **Frontend Validation**: Sidebar and route checks prevent bypasses for normal users
3. **Session Isolation**: Each user's permissions fetched on login
4. **Admin Control**: Only admins can modify role permissions
5. **Audit Trail**: All changes persisted to database (consider adding audit logs)

## Performance Considerations

1. **Caching**: Permissions cached in localStorage and auth context
2. **Network**: Extra `/api/users/me/` call on auth check (minor overhead)
3. **Database**: RolePermission table has one row per role (9 rows max)
4. **Frontend**: No expensive permission checks (simple array lookup)

## Future Enhancements

1. **Audit Logging**: Track who changed permissions and when
2. **User-Level Permissions**: Override role permissions for specific users
3. **Dynamic Permission Groups**: Organize permissions into categories
4. **Permission Inheritance**: Derive permissions from parent roles
5. **Expiring Permissions**: Grant temporary elevated access
6. **Permission Analytics**: Track which permissions are used most

## Troubleshooting

### Migrations Not Running
```bash
# Check migration status
python manage.py showmigrations

# If stuck, inspect migrations
python manage.py sqlmigrate api 0XXX

# Create empty migration to clear state
python manage.py makemigrations --empty api --name fix_rolepermission
```

### Permissions Not Persisting
1. Verify RolePermission table exists: `sqlite3 db.sqlite3 ".tables"`
2. Check backend logs for PATCH errors
3. Verify token is valid (check auth)
4. Check browser console for API errors

### Sidebar Not Filtering
1. Check auth context has permissions: Open DevTools → useAuth hook
2. Verify permissions array is not empty
3. Check AppSidebar receives permissions prop
4. Verify URL paths match exactly

### Routes Not Protected
1. Check ProtectedRoute component is wrapped around all routes
2. Verify permissions are returned from `/api/users/me/`
3. Check console for access denied logs
4. Verify permission paths match route names

## Implementation Files

**Backend**:
- `backend/api/models.py` - RolePermission model
- `backend/api/views.py` - Auth endpoints, role_permissions, helper functions
- `backend/api/urls.py` - Routes (already configured)

**Frontend**:
- `src/hooks/useAuth.tsx` - Auth context with permissions
- `src/pages/Auth.tsx` - Login/signup with permission storage
- `src/pages/Roles.tsx` - Permission UI integration
- `src/pages/RolesManagement.tsx` - Permission UI integration
- `src/components/AppSidebar.tsx` - Sidebar filtering
- `src/components/ProtectedRoute.tsx` - Route protection

## Support

For issues or questions:
1. Check browser console for errors
2. Check backend logs: `python manage.py > debug.log 2>&1`
3. Verify database integrity: Auth user exists, permissions are valid lists
4. Test with curl: `curl -H "Authorization: Bearer TOKEN" http://localhost:8000/api/users/me/`
