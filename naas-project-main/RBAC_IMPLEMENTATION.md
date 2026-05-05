# Role-Based Access Control (RBAC) Implementation Guide

## Overview
This document describes the complete implementation of role-based access control (RBAC) in the naas-project application. The system restricts user access based on their assigned role, enforcing restrictions both at the frontend (menu visibility and route protection) and backend (API authorization).

## System Architecture

### Roles
The application supports six roles:
- **Engineering**: Access to engineering-specific features (heatmaps, device configurations)
- **Vendor**: Access to vendor management features
- **Developer**: Full administrative access (used for developers and admins)
- **Management**: Full administrative access (similar to Developer)
- **Finance**: Access to financial features (subscriptions, invoices, reports)
- **Operations**: Access to operational features (inventory, delivery, stores)

### Database Changes

#### CustomUser Model Update
The `department` field has been renamed to `role` in the `CustomUser` model:

```python
class CustomUser(AbstractUser):
    ROLE_CHOICES = [
        ('Engineering', 'Engineering'),
        ('Vendor', 'Vendor'),
        ('Developer', 'Developer'),
        ('Management', 'Management'),
        ('Finance', 'Finance'),
        ('Operations', 'Operations'),
    ]
    role = models.CharField(max_length=50, choices=ROLE_CHOICES, blank=True, null=True)
```

#### Migration
A migration file (`0007_rename_department_to_role.py`) handles:
1. Adding the new `role` field
2. Copying and mapping data from `department` to `role`
3. Removing the old `department` field

**To apply the migration:**
```bash
python manage.py migrate
```

## Backend Implementation

### 1. API Authorization (backend/api/authentication.py)

#### Permission Classes
Pre-built permission classes for common role checks:
- `IsEngineering`: Requires Engineering role
- `IsVendor`: Requires Vendor role
- `IsDeveloper`: Requires Developer role
- `IsManagement`: Requires Management role
- `IsFinance`: Requires Finance role
- `IsOperations`: Requires Operations role
- `IsAdminOrManagement`: Allows Management, Developer, or staff

#### Role-Based Decorator
Use the `@require_role` decorator to protect views:

```python
from api.authentication import require_role

@require_role('Engineering', 'Developer', 'Management')
@api_view(['GET'])
def engineering_data(request):
    # Only users with Engineering, Developer, or Management roles can access
    return Response({'data': 'engineering info'})
```

#### Using Permission Classes
```python
from api.authentication import IsEngineering
from rest_framework.decorators import api_view, permission_classes

class MyViewSet(viewsets.ModelViewSet):
    permission_classes = [IsEngineering]
```

### 2. Login Endpoint
The login endpoint returns the user's role:

```json
{
  "token": "abc123...",
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "full_name": "User Name",
    "role": "Engineering",
    "enabled": true
  }
}
```

### 3. Signup with Role
When creating users via API, specify the role:

```json
{
  "email": "newuser@example.com",
  "password": "password123",
  "full_name": "New User",
  "role": "Engineering"
}
```

### 4. Filter Users by Role
Query parameter to filter users by role:

```bash
GET /api/users/?role=Engineering
```

## Frontend Implementation

### 1. Authentication Hook (src/hooks/useAuth.tsx)
The `useAuth` hook now includes the user's role:

```typescript
const { user, loading, signOut } = useAuth();

// Access user's role
if (user?.role === 'Engineering') {
  // Show engineering-specific features
}
```

### 2. RBAC Configuration (src/lib/rbac.ts)
Central configuration file defining:
- **roleRouteMapping**: Which routes each role can access
- **roleMenuMapping**: Which menu items to show for each role
- Helper functions: `canAccessRoute()`, `getMenuForRole()`

Example:
```typescript
export const roleRouteMapping: Record<UserRole, string[]> = {
  Engineering: [
    '/',
    '/engineering/my-heatmaps',
    '/engineering/device-configurations',
    // ... other allowed routes
  ],
  // ... other roles
};
```

To add or modify access rules, edit this configuration file.

### 3. Protected Route Component (src/components/ProtectedRoute.tsx)
Wrapper component that enforces role-based access:

```typescript
<ProtectedRoute requiredRoles={['Engineering', 'Developer']}>
  <MyComponent />
</ProtectedRoute>
```

Features:
- Redirects to `/access-denied` if user lacks required role
- Shows loading while checking authentication
- Prevents direct URL access to unauthorized pages

### 4. Dynamic Sidebar (src/components/AppSidebar.tsx)
The sidebar now dynamically filters menu items based on user role:
- Only shows sections accessible to the user's role
- Displays the user's role under their name in the sidebar header
- No frontend RBAC configuration needed—automatically reads from `useAuth()`

### 5. Access Denied Page (src/pages/AccessDenied.tsx)
Displayed when users attempt to access unauthorized pages:
- Shows clear access denied message
- Provides buttons to return to dashboard or go back
- No sidebar shown on this page

### 6. App Routing (src/App.tsx)
Routes are wrapped with `ProtectedRoute` and role requirements:

```tsx
<Route 
  path="engineering/my-heatmaps" 
  element={
    <ProtectedRoute requiredRoles={['Engineering', 'Developer', 'Management']}>
      <MyHeatmaps />
    </ProtectedRoute>
  } 
/>
```

Route access control by role:
- **Engineering**: Engineering features only
- **Vendor**: Vendor management
- **Developer**: Full access (admin role)
- **Management**: Full access (executive role)
- **Finance**: Finance features
- **Operations**: Operational features

## Deployment Steps

### 1. Backend Setup
```bash
# Apply migrations
python manage.py migrate

# Create admin user (optional)
python manage.py create_admin
```

### 2. Frontend Build
```bash
npm run build
```

### 3. Environment Variables
Ensure backend and frontend are properly configured to communicate.

### 4. Database
Verify the migration was applied successfully:
```bash
# Check if new 'role' column exists
python manage.py dbshell
```

## Testing RBAC

### 1. Test Backend Authorization
```bash
# Try to access engineering endpoint without Engineering role
curl -H "Authorization: Bearer other-user-token" http://localhost:8000/api/engineering-data/

# Should return 403 Forbidden with message:
# {"detail": "Access denied. Required role(s): Engineering, Developer"}
```

### 2. Test Frontend Route Protection
1. Log in as Engineering user
2. Verify only Engineering menu items show
3. Try to access `/invoices` (Finance-only) via URL
4. Should redirect to `/access-denied`

### 3. Test Login Returns Role
```bash
# Login and check response includes role
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'

# Response should include:
# "role": "Engineering"
```

## Configuration & Customization

### Add New Role
1. Add to `ROLE_CHOICES` in `backend/api/models.py`:
```python
ROLE_CHOICES = [
    ('NewRole', 'NewRole'),
    # ... other roles
]
```

2. Add to `useRoleMapping` in `src/lib/rbac.ts`:
```typescript
export const roleRouteMapping: Record<UserRole, string[]> = {
  NewRole: [
    '/',
    // ... accessible routes
  ]
};
```

3. Add menu items in `roleMenuMapping`

### Modify Route Access
Edit `src/lib/rbac.ts`:

```typescript
// Add route to Engineering role
roleRouteMapping.Engineering.push('/new-engineering-feature');

// Or change which roles can access a route
roleRouteMapping.Finance.push('/invoices', '/reports');
```

### Add Protected Endpoint
Backend (e.g., `backend/api/views.py`):
```python
from authentication import require_role

@require_role('NewRole', 'Developer', 'Management')
@api_view(['GET'])
def my_protected_endpoint(request):
    return Response({'data': 'sensitive info'})
```

Frontend (e.g., `src/App.tsx`):
```tsx
<Route 
  path="feature"
  element={
    <ProtectedRoute requiredRoles={['NewRole']}>
      <FeatureComponent />
    </ProtectedRoute>
  }
/>
```

## API Endpoints

### Authentication
- `POST /api/auth/login/` - Login (returns role)
- `POST /api/auth/signup/` - Sign up (includes role parameter)
- `POST /api/auth/logout/` - Logout

### User Management
- `GET /api/users/` - List users (with optional `?role=` filter)
- `GET /api/users/me/` - Get current user (includes role)
- `POST /api/users/` - Create user (with role)
- `PATCH /api/users/{id}/` - Update user (including role)
- `DELETE /api/users/{id}/` - Delete user

## Troubleshooting

### User Can't See Menu Items
1. Check user's role in database: `CustomUser.objects.filter(email='...').values('role')`
2. Verify role is in `roleMenuMapping` in `src/lib/rbac.ts`
3. Check browser console for errors

### "Access Denied" on Valid Route
1. Verify user's role: `console.log(user.role)` in browser console
2. Check `ProtectedRoute` `requiredRoles` includes user's role in `src/App.tsx`
3. Verify route exists in `roleRouteMapping` in `src/lib/rbac.ts`

### Backend API Returns 403
1. Check endpoint has `@require_role()` decorator with correct roles
2. Verify user's token is valid: Check in `Authorization` header
3. Inspect API response for role requirement details

### Role Not Showing in User Profile
1. Ensure database migration has been applied
2. Force logout and re-login to refresh user data
3. Check `useAuth` hook is properly returning role from API

### Old "Department" Field Still Appearing
1. Verify migration `0007_rename_department_to_role` has been applied
2. Restart backend/frontend
3. Clear browser cache and local storage
4. Check all Python files have been updated to use `role` instead of `department`

## Security Considerations

1. **Frontend is cosmetic**: Always enforce access control on the backend
2. **URL manipulation**: Users cannot access protected routes directly—route guards enforce backend rules
3. **Token validation**: All API endpoints validate user's role based on their token
4. **Role persistence**: Role is stored in database and persisted on login

## Summary of Changes

### Backend Files Modified
- `backend/api/models.py` - CustomUser model (department → role)
- `backend/api/views.py` - Updated all references to role, login/signup endpoints
- `backend/api/serializers.py` - Updated UserSerializer field list
- `backend/api/authentication.py` - Added role-based permissions and decorators
- `backend/api/management/commands/create_admin.py` - Updated to use role
- `backend/api/management/commands/init_app.py` - Updated to use role
- **New migration**: `backend/api/migrations/0007_rename_department_to_role.py`

### Frontend Files Created
- `src/lib/rbac.ts` - Role configuration and helper functions
- `src/components/ProtectedRoute.tsx` - Route protection component
- `src/pages/AccessDenied.tsx` - Access denied page

### Frontend Files Modified
- `src/hooks/useAuth.tsx` - Added role to AuthUser interface
- `src/components/AppSidebar.tsx` - Dynamic role-based menu rendering
- `src/components/Layout.tsx` - Handle access-denied route
- `src/App.tsx` - Added ProtectedRoute wrappers and access-denied route

