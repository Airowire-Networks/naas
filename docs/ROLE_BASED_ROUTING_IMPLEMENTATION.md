# Strict Role-Based Routing Implementation Guide

## Overview
This document describes the comprehensive role-based routing and access control system implemented in the Airowire NaaS Platform. The system ensures that:

1. **Immediate Role-Based Redirect**: After login, users are immediately redirected to their role-specific landing page
2. **Strict Page Access Protection**: Unauthorized access attempts redirect to `/access-denied` and never to a different role's dashboard
3. **Dynamic Sidebar Filtering**: Sidebar menus are completely filtered based on the user's role
4. **Multi-Layer Guards**: Access is enforced at multiple levels (Auth, Layout, Route Guard)

---

## Architecture

### 1. Role Definitions (`src/lib/rbac.ts`)

**Available Roles:**
- `admin` - Full system access, unrestricted
- `operations` - Store operations, inventory, delivery, labelling
- `finance` - Subscriptions, invoices
- `project_manager` - Project operations, device configurations
- `engineering` - Engineering heatmaps, device configurations
- `vendors` - Vendor management
- `isp` - ISP management
- `network` - Network operations
- `reports` - Reports dashboard

### 2. Key Functions in RBAC Module

#### `canAccessRoute(userType, routePath): boolean`
- **Purpose**: Determines if a user can access a specific route
- **Logic**:
  - Admin role: Always returns `true` (unrestricted)
  - Other roles: Route must be in their whitelisted `allowedRoutesByRole` array
- **Used by**: ProtectedRoute, Layout

#### `getLandingPageForRole(userType): string`
- **Purpose**: Returns the role-specific landing page URL
- **Mappings**:
  - Admin → `/dashboard`
  - Engineering → `/engineering/my-heatmaps`
  - All others → `/dashboard`
- **Used by**: Auth.tsx (immediate post-login redirect)

#### `getMenuForUserType(userType): MenuItem[]`
- **Purpose**: Returns the sidebar menu items filtered for the user's role
- **Ensures**: Sidebar only shows links the user has access to
- **Used by**: AppSidebar.tsx

#### `isAdminRole(userType): boolean`
- **Purpose**: Quick check if user is admin
- **Used by**: ProtectedRoute, Layout for admin-only page guards

#### `getAdminOnlyRoutes(): string[]`
- **Purpose**: Returns list of admin-only routes
- **Current admin routes**: `/users`, `/roles`, `/role-comparison`

---

## Implementation Details

### Layer 1: Authentication & Immediate Redirect (`src/pages/Auth.tsx`)

**What happens during login:**

```
1. User enters credentials
2. POST /api/auth/login/
3. Receive response with token + user data (including user_type)
4. Store token in localStorage
5. Store user_type in localStorage for instant availability
6. Call getLandingPageForRole(user_type) to get role-specific landing page
7. Redirect to landing page (NOT to "/" which would require Layout.tsx redirect)
8. User sees their role-specific page immediately
```

**Key improvements:**
- Previously: `/` → Layout.tsx would redirect to role page (2 redirects)
- Now: Directly to role page after login (1 redirect)
- User never sees a wrong role's dashboard

---

### Layer 2: Route Guards (`src/components/ProtectedRoute.tsx`)

**Flow:**
```
User clicks a link or navigates to a route
  ↓
Is user authenticated?
  → No: Redirect to /auth
  → Yes: Continue
  ↓
Is user's role loaded?
  → No: Show loading spinner (wait for role resolution)
  → Yes: Continue
  ↓
Is it an admin-only page? (/users, /roles, /role-comparison)
  → Yes: Is user admin?
    → No: Redirect to /access-denied
    → Yes: Render page
  → No: Continue
  ↓
Can user's role access this route?
  → No: Redirect to /access-denied
  → Yes: Render page ✓
```

**Important:** 
- Unauthorized users are redirected to `/access-denied`, NOT sent back to their allowed page
- This ensures they see an error page and understand the restriction
- No silent redirects that confused users

---

### Layer 3: Layout Navigation Guard (`src/components/Layout.tsx`)

**Purpose:** Catch and prevent unauthorized navigation that bypassed route guards

**Flow:**
```
User loaded Layout (wrapped all app routes)
  ↓
Is user authenticated?
  → No: Redirect to /auth
  ↓
Is role loaded?
  → No: Wait
  ↓
Are we on /auth or /access-denied?
  → Yes: Render without sidebar, continue
  ↓
Are we on root path /?
  → Yes: Redirect to role landing page
  → No: Continue
  ↓
Is this an admin-only page?
  → Yes: Is user admin?
    → No: Redirect to /access-denied
    → Yes: Continue
  ↓
Does role have access to this route?
  → No: Redirect to /access-denied (with warning log)
  → Yes: Render sidebar + content ✓
```

---

### Layer 4: Sidebar Filtering (`src/components/AppSidebar.tsx`)

**What it does:**
- Gets menu items specific to user's role: `getMenuForUserType(userType)`
- Only renders the menu items the user can access
- Recursive rendering for sub-items
- Visual indication of current page

**Result:** Users only see navigation items they're allowed to use

---

## Route Configuration

### Admin Routes (Unrestricted)
```
Empty array in allowedRoutesByRole means:
- All routes accessible
- Sidebar shows all menu items
- No pages blocked
```

### Admin-Only Routes (Explicit Checks)
```
These ALWAYS require admin role:
- /users (User management)
- /roles (Role configuration)
- /role-comparison (Role comparison dashboard)
```

### Role-Specific Routes

**Operations:**
- `/dashboard`, `/documents`, `/profile`, `/upload`
- `/stores`, `/stores/add`, `/inventory`, `/delivery`, `/labelling`

**Finance:**
- `/dashboard`, `/documents`, `/profile`, `/upload`
- `/subscriptions`, `/invoices`

**Project Manager:**
- `/dashboard`, `/documents`, `/profile`, `/upload`
- `/project-manager` (with all sub-routes)
- `/stores/add`, `/additional-assets`

**Engineering:**
- `/dashboard`, `/documents`, `/profile`, `/upload`
- `/engineering/my-heatmaps`, `/engineering/device-configurations`

**Vendors:**
- `/dashboard`, `/documents`, `/profile`, `/upload`
- `/vendors` (with all sub-routes)

**ISP/Network/Reports:**
- `/dashboard`, `/documents`, `/profile`, `/upload`
- Their specific management pages

---

## Testing Scenarios

### Scenario 1: Engineering User Tries to Access Admin Pages
```
1. Login as engineering user
2. Redirected to /engineering/my-heatmaps ✓
3. Try to navigate to /users
   → ProtectedRoute checks: isAdminRole(engineering) = false
   → Redirect to /access-denied ✓
4. Try to navigate to /dashboard
   → canAccessRoute(engineering, /dashboard) = true
   → Allowed ✓
```

### Scenario 2: Admin User Full Access
```
1. Login as admin user
2. Redirected to /dashboard ✓
3. Navigate to /users
   → isAdminRole(admin) = true
   → Allowed ✓
4. Navigate to any route
   → canAccessRoute(admin, any_route) = true
   → Allowed ✓
5. All sidebar items visible ✓
```

### Scenario 3: Bypassing Route Via URL Bar
```
1. Logged in as vendors user
2. Try direct URL: /project-manager
3. Browser navigates
4. Layout.tsx checks: canAccessRoute(vendors, /project-manager) = false
5. Redirect to /access-denied ✓
6. User sees error and understands restriction
```

### Scenario 4: Logout Flow
```
1. User clicks logout
2. useAuth.signOut() clears token and user_type from localStorage
3. All guards check for token → not found
4. Redirect to /auth ✓
```

---

## Role Caching & Performance

### Why Cache user_type in localStorage?

Without caching:
- Every page load requires API call to `/api/users/me/`
- Sidebar flickers while loading
- Possible redirect delays

With caching:
- Instant role availability in useAuth hook
- Sidebar renders immediately
- Smooth user experience
- Falls back to cached value if API fails temporarily

### How It Works:
```
Login:
  1. API returns user_type
  2. Store in localStorage immediately
  3. Later: useAuth hook retrieves and validates

Page Navigation:
  1. useAuth hook gets from localStorage (instant)
  2. useAuth hook also validates with /api/users/me/
  3. If mismatch: use API value (real source of truth)
  4. Update localStorage to stay in sync
```

---

## Error Scenarios & Handling

### Scenario: Role Not Resolved Yet
```
User logs in, page loads faster than API responds:
  → ProtectedRoute shows "Verifying permissions..." loading
  → User waits ~100-500ms
  → Role loads from API
  → Page renders with correct guards applied
```

### Scenario: Invalid Role in DB
```
API returns invalid role (data corruption):
  → useAuth.tsx normalizes it
  → Falls back to cached value if available
  → Falls back to 'engineering' (safe default)
  → User can still use the app
  → Admin notified via logging
```

### Scenario: Token Expired
```
User's token expires while using app:
  → Next API call returns 401
  → useAuth hook detects auth failure
  → Clears localStorage
  → ProtectedRoute redirects to /auth
  → User prompted to log in again
```

---

## Code Examples

### Protecting a New Page

**Step 1: Add to RBAC configuration**
```typescript
// src/lib/rbac.ts
const allowedRoutesByRole: Record<UserType, string[]> = {
  admin: [], // Always allowed
  operations: [...commonRoutes, '/new-page'],  // Add here
  // ... other roles
};
```

**Step 2: Create Route in App.tsx**
```typescript
<Route path="new-page" element={<ProtectedRoute><NewPage /></ProtectedRoute>} />
```

**Step 3: Add to Sidebar Menu**
```typescript
// src/lib/rbac.ts
const MENU_OPERATIONS: MenuItem = {
  title: 'Operations',
  url: '',
  subItems: [
    // ... existing items
    { title: 'New Page', url: '/new-page', subItems: [] },
  ],
};
```

**That's it!** The guards automatically protect it.

### Making a Page Admin-Only

**Step 1: Create Route in App.tsx**
```typescript
<Route path="admin/special" element={<ProtectedRoute><SpecialAdmin /></ProtectedRoute>} />
```

**Step 2: Lists path as admin-only in ProtectedRoute** 
```typescript
// src/components/ProtectedRoute.tsx
const adminOnlyPaths = ['/users', '/roles', '/role-comparison', '/admin/special'];
```

**Step 3: Add to Admin Sidebar**
```typescript
// src/lib/rbac.ts
const MENU_ADMIN_SPECIAL: MenuItem = { 
  title: 'Special', 
  url: '/admin/special', 
  subItems: [] 
};

menuByType: { admin: [..., MENU_ADMIN_SPECIAL], ... }
```

---

## Logging & Debugging

### Enable Debug Logs
Set `VITE_DEBUG=true` in `.env` to see console logs:

```
✓ User authenticated: bharatis@airowire.com
✓ Role loaded: admin
📍 Redirecting to role landing page: /dashboard (role: admin)
🚫 Non-admin user (engineering) tried to access admin page: /users
🚫 Access denied for user (vendors) on route: /project-manager
```

### Console Patterns:
- `✓` - Success/allowed action
- `📍` - Redirect happening
- `🚫` - Access denied/blocked
- `⚠️` - Warning (unexpected state)
- `🔐` - Security-related action

---

## Performance Considerations

### Assets Loaded
- Role-based routing: **No additional bundles**
- Uses existing RBAC config
- Minimal runtime cost

### Initial Load Time
- With proper caching: **<100ms** additional delay
- Most time spent on API calls, not routing logic

### Optimization Tips
1. **Preload user data** while displaying loading spinner
2. **Cache role in localStorage** with API validation
3. **Lazy load menu building** if 100+ routes exist
4. **Use React.memo** on role-aware components

---

## Maintenance & Future Updates

### Adding New Roles
1. Add to `UserType` union type
2. Add to `ROLE_LABELS` map
3. Add to `ALL_ROLES` array
4. Add to `allowedRoutesByRole` map
5. Add menu config in `menuByType`

### Modifying role Permissions
1. Update `allowedRoutesByRole[roleName]`
2. Regenerate sidebar with new menus
3. Test all unauthorized access paths

### Removing Deprecated Routes
1. Remove from all `allowedRoutesByRole` entries
2. Remove from App.tsx routes
3. Remove from sidebar menu configs
4. Delete the component file

---

## Comparison: Before vs After

| Feature | Before | After |
|---------|--------|-------|
| **Post-Login Redirect** | → / → Layout → role page (2 steps) | → role page (1 step) |
| **Wrong Role Dashboard** | Visible momentarily | Never visible |
| **Unauthorized Access** | Silent redirect to allowed page (confusing) | Explicit /access-denied page |
| **Sidebar Flicker** | Yes (while loading role) | No (cached) |
| **Admin Page Access** | Soft check in Layout | Multi-layer guards + explicit check |
| **Engineering User on /users** | Silently sent to /dashboard | Sent to /access-denied with warning |
| **Sidebar Menu Items** | All roles see similar items | Only role-specific items shown |

---

## Support & Troubleshooting

### User logged in but sees blank page
- Check browser console for errors
- Verify token in localStorage
- Check if API returns valid user_type
- Restart backend and frontend

### Sidebar shows wrong items
- Clear localStorage and refresh
- Check RBAC config matches role
- Verify menuByType mapping for that role

### User gets stuck on /access-denied
- Check user's role in database
- Verify role is in VALID_ROLES list in useAuth.tsx
- Check allowed routes for that role in rbac.ts

### Can't access admin pages as admin
- Verify API returns user_type: 'admin'
- Check localStorage has 'admin' value
- Verify role is not being normalized to something else

---

## Files Modified

1. **src/lib/rbac.ts** - Added landing page, admin role checks, admin-only routes
2. **src/pages/Auth.tsx** - Immediate role-based redirect after login
3. **src/components/ProtectedRoute.tsx** - Enhanced with admin-only page checks
4. **src/components/Layout.tsx** - Stricter access control with admin checks
5. **src/hooks/useAuth.tsx** - No changes needed (already working correctly)
6. **src/components/AppSidebar.tsx** - No changes needed (already filters by role)

---

## Next Steps

1. **Test all roles** with unauthorized pages
2. **Monitor console logs** for access attempts
3. **Verify database** has correct user_type values
4. **Update documentation** for end users about role restrictions
5. **Consider additional audit logging** for security monitoring

---

**Last Updated:** April 10, 2026
**Status:** ✅ Implementation Complete and Ready for Testing
