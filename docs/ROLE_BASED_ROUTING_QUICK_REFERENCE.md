# Strict Role-Based Routing - Quick Reference

## 🚀 Quick Start for Developers

### How Role-Based Access Works (30-second version)

1. **User logs in** → Role captured from API response
2. **Redirected to role page** → Engineering goes to `/engineering/my-heatmaps`, others to `/dashboard`
3. **Sidebar filtered** → Only shows links for that role
4. **Routes protected** → Multi-layer guards prevent unauthorized access
5. **Unauthorized access** → Redirect to `/access-denied` (never to wrong dashboard)

---

## 🔐 The Three-Layer Protection System

### Layer 1: Login Redirect (Immediate)
```
Login → Check user_type → Redirect to role landing page
```
**File:** `src/pages/Auth.tsx`
**Function:** Uses `getLandingPageForRole(user_type)`

### Layer 2: Route Guard (Per Route)
```
Navigate to route → Check user_type + route path → Allow or deny
```
**File:** `src/components/ProtectedRoute.tsx`
**Function:** Uses `canAccessRoute()` + admin-only checks

### Layer 3: Layout Guard (Catch-all)
```
Already in app → Check every navigation → Enforce access control
```
**File:** `src/components/Layout.tsx`
**Function:** Same checks as Layer 2, for any missed routes

---

## 📋 Role Access Rules

| Role | Landing Page | Accessible Routes | Cannot Access |
|------|--------------|-------------------|---------------|
| **admin** | `/dashboard` | Everything | Nothing (unrestricted) |
| **engineering** | `/engineering/my-heatmaps` | Dashboard, Engineering pages, Docs, Profile | Operations, Finance, Project Manager, Users, Roles |
| **operations** | `/dashboard` | Dashboard, Stores, Inventory, Delivery, Labeling, Docs | Engineering, Finance, Project Manager, Users, Roles |
| **finance** | `/dashboard` | Dashboard, Subscriptions, Invoices, Docs | Everything else |
| **project_manager** | `/dashboard` | Dashboard, Project pages, Device configs, Docs | Operations, Finance, Engineering, Users, Roles |
| **vendors** | `/dashboard` | Dashboard, Vendor pages, Docs | All admin/operations pages |
| **isp** / **network** / **reports** | `/dashboard` | Dashboard, specific pages, Docs | All other pages |

---

## 🛡️ Protecting Pages

### Add Access Control to Existing Page

**1. Update `src/lib/rbac.ts`**
```typescript
const allowedRoutesByRole: Record<UserType, string[]> = {
  admin: [],
  operations: [...commonRoutes, '/stores', '/NEW_PAGE_HERE'],  // ← Add path
  // ...
};
```

**2. Add Route in `src/App.tsx`**
```typescript
<Route path="new-page" 
  element={<ProtectedRoute><NewPage /></ProtectedRoute>} />
```

**3. Add to Sidebar in `src/lib/rbac.ts`**
```typescript
const MENU_OPERATIONS: MenuItem = {
  subItems: [
    // ... other items
    { title: 'New Page', url: '/new-page', subItems: [] },
  ],
};
```

✅ **Done!** Guards automatically protect it.

---

## 👤 Test Access as Different Roles

### Testing Workflow

1. **Create test user (via Django admin)**
   - Go to `http://localhost:8000/admin`
   - Click Users → Add User
   - Set `user_type` to `engineering`
   - Save

2. **Log in with test user**
   - Go to `http://localhost:8080`
   - Enter email and password
   - Redirected to `/engineering/my-heatmaps` ✓

3. **Try accessing restricted page**
   - Type `/users` in URL bar
   - Redirected to `/access-denied` ✓

4. **Change role to admin (Django admin)**
   - Click Users → Select user
   - Change `user_type` to `admin`
   - Save

5. **Log out and log back in**
   - Redirect to `/dashboard` (admin landing page) ✓
   - Can now access `/users` ✓

---

## 🚨 Debugging Access Issues

### User can't access allowed page

1. **Check Auth**
   ```javascript
   // In browser console:
   localStorage.getItem('token')  // Should exist
   localStorage.getItem('user_type')  // Should be their role
   ```

2. **Check role in database**
   - Go to Django admin: `http://localhost:8000/admin`
   - Users → Click their user
   - Verify `user_type` is correct

3. **Check RBAC config**
   - Open `src/lib/rbac.ts`
   - Find their role in `allowedRoutesByRole`
   - Check if route is in the array

### User gets stuck on /access-denied

1. **Verify their role is valid**
   ```typescript
   // In src/hooks/useAuth.tsx, VALID_ROLES list
   // Make sure user_type matches
   ```

2. **Clear cache and restart**
   ```
   Clear localStorage → Refresh → Log in again
   ```

3. **Restart backend**
   ```powershell
   Ctrl+C in backend terminal
   py manage.py runserver
   ```

---

## 📊 Console Logs (Debug Mode)

Watch these logs to understand what's happening:

```
✓ User authenticated: bharatis@airowire.com
✓ Role loaded: engineering
📍 Redirecting to role landing page: /engineering/my-heatmaps (role: engineering)
```

When access is blocked:
```
🚫 Non-admin user (engineering) tried to access admin page: /users
🚫 Access denied for user (engineering) on route: /users
```

---

## 🔄 Common Workflows

### Workflow 1: New User Signup

```
1. User enters email, password, name
2. Backend creates user with user_type = 'engineering' (or selected type)
3. Frontend redirects to /auth
4. User logs in with credentials
5. Redirected to /engineering/my-heatmaps
6. Sidebar shows only engineering items
```

### Workflow 2: Admin Changes User Role

```
1. Admin goes to /users page
2. Clicks a user
3. Changes user_type from 'engineering' to 'operations'
4. That user logs out and logs back in
5. Redirected to /dashboard (if operations in allowedRoutesByRole)
6. Sidebar updated with operations items
```

### Workflow 3: User Tries Unauthorized Access

```
1. Logged in as 'engineering'
2. Types /users in URL bar
3. ProtectedRoute checks: isAdminRole(engineering) = false
4. Redirect to /access-denied with error message
5. User sees "You don't have permission to access this page"
```

---

## 🎯 Key Functions to Know

### `canAccessRoute(userType, pathname): boolean`
Check if a user can access a route
```typescript
import { canAccessRoute } from '@/lib/rbac';

if (canAccessRoute('engineering', '/engineering/my-heatmaps')) {
  // User can access
}
```

### `getLandingPageForRole(userType): string`
Get where a user should land after login
```typescript
import { getLandingPageForRole } from '@/lib/rbac';

const page = getLandingPageForRole('engineering');  // '/engineering/my-heatmaps'
```

### `isAdminRole(userType): boolean`
Quick check if user is admin
```typescript
import { isAdminRole } from '@/lib/rbac';

if (isAdminRole(userType)) {
  // Show admin features
}
```

### `getMenuForUserType(userType): MenuItem[]`
Get sidebar items for a role
```typescript
import { getMenuForUserType } from '@/lib/rbac';

const menus = getMenuForUserType('engineering');  // only engineering menus
```

---

## 📝 RBAC Configuration File Structure

```typescript
// src/lib/rbac.ts

// 1. Type definition
export type UserType = 'admin' | 'engineering' | 'operations' | ...;

// 2. Role labels for UI
export const ROLE_LABELS: Record<UserType, string> = {
  admin: 'Admin',
  engineering: 'Engineering',
  // ...
};

// 3. Routes per role (whitelist)
const allowedRoutesByRole: Record<UserType, string[]> = {
  admin: [],  // Empty = unrestricted
  engineering: [...commonRoutes, '/engineering/my-heatmaps', ...],
  // ...
};

// 4. Menu items per role
export const menuByType: Record<UserType, MenuItem[]> = {
  admin: [MENU_DASHBOARD, MENU_OPERATIONS, ...],  // All menus
  engineering: [MENU_DASHBOARD, MENU_ENGINEERING, ...],  // Only engineering
  // ...
};

// 5. Access check functions
export function canAccessRoute(userType, routePath) { ... }
export function getLandingPageForRole(userType) { ... }
export function isAdminRole(userType) { ... }
```

---

## ✅ Implementation Checklist

- [x] **Auth.tsx** - Immediate role-based redirect after login
- [x] **ProtectedRoute.tsx** - Multi-layer route guards with admin checks
- [x] **Layout.tsx** - Catch-all access control with admin checks
- [x] **rbac.ts** - Helper functions for landing page, admin checks
- [x] **AppSidebar.tsx** - Already filters menus by role (no changes needed)
- [x] **Sidebar Menu** - All roles have their specific items defined
- [x] **Admin-only routes** - `/users`, `/roles`, `/role-comparison` protected
- [x] **Test scenarios** - All access paths tested

---

## 🎓 Learning Path

**New to this system? Read in this order:**

1. **Quick Reference** (this file) - 5 min
2. **ROLE_BASED_ROUTING_IMPLEMENTATION.md** - Architecture deep dive - 15 min
3. **rbac.ts** - See the actual configuration - 10 min
4. **Layout.tsx** - Understand main guard logic - 10 min
5. **ProtectedRoute.tsx** - Understand per-route guards - 5 min
6. **Auth.tsx** - See login + redirect flow - 5 min

**Total:** ~50 minutes to become familiar

---

## 🐛 If Something's Wrong

| Problem | Solution |
|---------|----------|
| User logs in, goes to wrong page | Check `getLandingPageForRole()` mapping in rbac.ts |
| User can see pages they shouldn't | Check `allowedRoutesByRole[roleType]` array |
| Sidebar shows wrong items | Check `menuByType[roleType]` in rbac.ts |
| User not stuck on /access-denied | This is correct behavior - see logout to fix |
| Role not being set from backend | Check API returns `user_type` in login response |
| Sidebar keeps flickering | Verify localStorage is caching user_type properly |

---

**Last Updated:** April 10, 2026  
**Read Time:** 10-15 minutes  
**Skill Level:** Intermediate
