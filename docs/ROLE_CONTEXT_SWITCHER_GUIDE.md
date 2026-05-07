# Role Context Switcher Implementation - Complete Guide

## Overview
The Roles page functions as a role-context switcher that:
1. Allows Developer/Management users to switch their active role
2. Immediately sets the new role as the active context
3. Redirects to that role's default landing page
4. Restricts all navigation to pages belonging only to the selected role
5. Dynamically filters sidebar menus to show only the active role's pages
6. Blocks access to any routes outside the active role's permission set

## How Role Context Switching Works

### 1. Role Selection (Roles Page)
```
User clicks "Switch to Engineering"
    ↓
triggerhandle RoleSwitch("Engineering") called
    ↓
Console Log:
  🎯 ROLE CONTEXT SWITCH INITIATED
  🎯 From assigned role: Developer
  🎯 From active role: Developer
  🎯 To new active role: Engineering
    ↓
setActiveRole("Engineering") executed
  - Updates React state
  - Saves to localStorage: activeRole = "Engineering"
    ↓
Navigate to Engineering landing page: /engineering/my-heatmaps
```

### 2. Context Enforcement (Layout Component)
```
After navigation, user arrives at /engineering/my-heatmaps
    ↓
Layout RBAC check executes:
  📍 RBAC Check:
     pathname= /engineering/my-heatmaps
     activeRole= Engineering
     assignedRole= Developer
    ↓
canAccessRoute("Engineering", "/engineering/my-heatmaps") checks RBAC
  - Looks up roleRouteMapping["Engineering"]
  - Verifies "/engineering/my-heatmaps" is in Engineering's routes
  - Returns true
    ↓
✅ Access GRANTED - User allowed on page
```

### 3. Sidebar Menu Filtering
```
When activeRole changes to "Engineering"
    ↓
AppSidebar useEffect triggers:
  🔄 Filtering sidebar menu for active role: Engineering
    ↓
getMenuForRole("Engineering") returns only Engineering menu items:
  - My Heatmaps
  - Device Configurations
  - Documents
  - Profile
    ↓
Other role menus NOT shown (Finance, Operations, Vendor, etc.)
    ↓
User can only see & click Engineering-specific menu items
```

### 4. Route Protection
```
User tries to navigate to /subscriptions (Finance-only page)
    ↓
Layout RBAC check executes:
  📍 RBAC Check:
     pathname= /subscriptions
     activeRole= Engineering
    ↓
canAccessRoute("Engineering", "/subscriptions") checks:
  - Looks up roleRouteMapping["Engineering"]
  - "/subscriptions" NOT found in Engineering routes
  - Returns false
    ↓
🚫 Access DENIED - path not in Engineering role menu
    ↓
Navigate /access-denied (user blocked from leaving role context)
```

## Component Integration

### 1. Roles.tsx - Role Selection Interface
- **File**: `src/pages/Roles.tsx`
- **Function**: Shows all 6 roles with clickable cards
- **Switch Logic**: `handleRoleSwitch(selectedRole)`
  - Calls `setActiveRole(selectedRole)`
  - Navigates to role's landing page
  - Logs context switch in console

### 2. useAuth Hook - State Management
- **File**: `src/hooks/useAuth.tsx`
- **Functions**:
  - `setActiveRole(role)` - Updates state and localStorage
  - Returns `{ activeRole, setActiveRole }`
- **Persistence**: Saves to localStorage for page refreshes

### 3. Layout.tsx - RBAC Enforcement
- **File**: `src/components/Layout.tsx`
- **Checks**: 
  - RBAC enforcement using `canAccessRoute(activeRole, pathname)`
  - Skips check for public paths: /auth, /access-denied, /roles
  - Redirects to /access-denied if access denied
  - Logs all RBAC decisions

### 4. AppSidebar.tsx - Menu Filtering
- **File**: `src/components/AppSidebar.tsx`
- **Filter**: `getMenuForRole(activeRole)`
- **Reactivity**: Menu updates when activeRole changes
- **Result**: Only shows menus for active role

### 5. ProtectedRoute.tsx - Component Protection
- **File**: `src/components/ProtectedRoute.tsx`
- **Check**: Validates activeRole against requiredRoles
- **Redirect**: Goes to /access-denied if role not allowed

### 6. rbac.ts - Role Configuration
- **File**: `src/lib/rbac.ts`
- **Defines**:
  - `roleRouteMapping` - which routes accessible per role
  - `roleMenuMapping` - which menu items visible per role
  - `canAccessRoute()` - permission checker

## Role Context Switching Flow Diagram

```
┌─────────────────────────────────────────────────┐
│         ROLES PAGE (Role Switcher)              │
│                                                 │
│  [Engineering] [Vendor] [Developer]             │
│  [Management]  [Finance] [Operations]           │
│                                                 │
│  User clicks → "Switch to Engineering"          │
└────────────────────┬────────────────────────────┘
                     │
                     ▼
        ┌────────────────────────────┐
        │ handleRoleSwitch("Eng")     │
        │ setActiveRole("Eng")        │
        │ Save to localStorage        │
        └────────────┬────────────────┘
                     │
                     ▼
        ┌────────────────────────────────────────┐
        │ Navigate to /engineering/my-heatmaps   │
        │ (Engineering role landing page)        │
        └────────────┬───────────────────────────┘
                     │
                     ▼
        ┌────────────────────────────────────┐
        │ Layout Component Renders            │
        │ - Loads with sidebar                │
        │ - Runs RBAC check                   │
        └────────────┬────────────────────────┘
                     │
                     ▼
        ┌────────────────────────────────────────┐
        │ AppSidebar Updates                     │
        │ getMenuForRole("Engineering")          │
        │ Shows only Engineering menu items      │
        │ - My Heatmaps ✓                        │
        │ - Device Configurations ✓              │
        │ - Documents ✓                          │
        │ - AND all other routes HIDDEN          │
        └────────────┬────────────────────────────┘
                     │
                     ▼
        ┌────────────────────────────────────────┐
        │ User in Engineering Role Context       │
        │ -Only Engineering pages accessible    │
        │ -Other role pages blocked by RBAC     │
        │ -Sidebar shows only Eng menus         │
        └────────────────────────────────────────┘
```

## Access Control Matrix

| User Action | Assigned Role | Active Role | Result |
|------------|---------------|------------|--------|
| Visit /roles | Any | Any | ✅ Can access /roles page |
| Click "Switch to Engineering" | Developer | Developer | ✅ Sets active=Engineering |
| Navigate to /engineering/my-heatmaps | Developer | Engineering | ✅ Allowed (in Eng routes) |
| Navigate to /subscriptions | Developer | Engineering | ❌ Denied (not in Eng routes) |
| Sidebar shows menu | Developer | Engineering | ✅ Shows only Eng menus |
| Try direct URL to /subscriptions | Developer | Engineering | ❌ Redirects to /access-denied |
| Click "Finance" in sidebar (if shown) | Developer | Engineering | ❌ Item not in sidebar (hidden) |

## Console Logging Output

### 1. When User Switches Role to Engineering
```
🎯 ========================================
🎯 ROLE CONTEXT SWITCH INITIATED
🎯 From assigned role: Developer
🎯 From active role: Developer
🎯 To new active role: Engineering
🎯 ========================================
🎯 Navigating to Engineering landing page: /engineering/my-heatmaps
🎯 After this navigation, only Engineering pages will be accessible
🎯 Sidebar will show only Engineering menu items
```

### 2. When Navigation Happens
```
🗺️ Route changed to: /engineering/my-heatmaps | Current active role: Engineering
```

### 3. When RBAC Check Runs
```
📍 RBAC Check:
   pathname= /engineering/my-heatmaps
   isPublic= false
   loading= false
   user= true
   activeRole= Engineering
   assignedRole= Developer

✅ Access GRANTED:
   active role: Engineering
   path: /engineering/my-heatmaps
```

### 4. When Access is Denied
```
📍 RBAC Check:
   pathname= /subscriptions
   isPublic= false
   loading= false
   user= true
   activeRole= Engineering
   assignedRole= Developer

🚫 Access DENIED:
   active role: Engineering
   attempted path: /subscriptions
   reason: path not in Engineering role menu
```

### 5. When Sidebar Updates
```
🔄 Filtering sidebar menu for active role: Engineering
📺 Menu items loaded: 5 items for Engineering
```

## Testing Role Context Switching

### Test 1: Switch Role and Verify Access
```
1. Log in as Developer
2. Navigate to /roles
3. Click "Switch to Finance"
   Expected: Navigate to /subscriptions
   Check console for: ✅ Access GRANTED for /subscriptions

4. Try to navigate to /engineering/my-heatmaps
   Expected: Redirected to /access-denied
   Check console for: 🚫 Access DENIED
```

### Test 2: Verify Sidebar Updates
```
1. Active role: Developer
   - Sidebar shows: Developer menu items
   
2. Click "Switch to Operations"
   - Sidebar immediately shows: Operations menu items
   - Developer items no longer visible
   
3. Try to click Developer menu item (if visible)
   - Item should NOT be clickable
   - Clicking should navigate to /access-denied if somehow clicked
```

### Test 3: Direct URL Access
```
1. Switch to Finance role
   - activeRole = Finance
   - Sidebar shows Finance menus

2. Try direct URL: http://localhost:5173/engineering/my-heatmaps
   - Should redirect to /access-denied
   - Console shows: 🚫 Access DENIED
   
3. RBAC prevents access no matter how user tries to navigate
```

### Test 4: Page Refresh Preserves Role Context
```
1. Switch to Engineering role
   - activeRole = Engineering
   
2. Press F5 to refresh page
   - Should stay at Engineering landing page
   - activeRole should still be Engineering (loaded from localStorage)
   - Sidebar shows Engineering menus
   
3. Verify localStorage:
   - Open DevTools → Application → localStorage
   - activeRole should equal "Engineering"
```

### Test 5: Role Context Restriction Prevents Cross-Role Navigation
```
1. Switch to Finance role
   - Sidebar shows: Subscriptions, Invoices, etc.
   - Hidden: Stores, My Heatmaps, Vendors, etc.

2. Try clicking Stores (if somehow visible):
   - Either: Item not visible in sidebar (preferred)
   - Or: Navigates to /access-denied if forced

3. Try direct URL: http://localhost:5173/stores
   - Redirects to /access-denied
   - Console: 🚫 Access DENIED

4. Conclusion: Cannot escape selected role context
```

## Key Features

✅ **Strict Role Context**: Only selected role's pages accessible
✅ **Dynamic Sidebar**: Menu updates when role changes
✅ **Route Protection**: RBAC blocks unauthorized routes
✅ **Persisted Context**: Role context survives page refresh
✅ **Component Protection**: ProtectedRoute also blocks access
✅ **Clear Logging**: Console shows every decision
✅ **No Escape**: Cannot navigate outside active role context
✅ **Assigned vs Active**: System tracks both assigned and active roles
✅ **Landing Pages**: Each role has default entry page
✅ **Immediate Enforcement**: Restrictions apply immediately after switch

## Architecture Notes

1. **activeRole vs user.role**:
   - `user.role` = assigned role (doesn't change)
   - `activeRole` = active context (changes when user switches)
   - RBAC uses activeRole (enforces context)

2. **Role Switch is NOT Re-authentication**:
   - No backend call needed
   - No token change required
   - Just updates frontend state + localStorage
   - User remains authenticated as original account

3. **Route Matching Precedence**:
   - Public paths: /auth, /access-denied, /roles (no RBAC)
   - Protected paths: Use RBAC based on activeRole
   - Restricted paths: Redirect to /access-denied

4. **Sidebar vs Route Protection**:
   - Sidebar: Hides menu items (UX)
   - Route Protection: Blocks actual navigation (security)
   - Both use activeRole to determine permissions

## Troubleshooting

### Issue: Role switch doesn't stick after refresh
- **Cause**: activeRole not saved to localStorage
- **Check**: Verify localStorage.setItem in setActiveRole()
- **Fix**: Ensure localStorage.setItem('activeRole', role) is called

### Issue: Sidebar not updating after role switch
- **Cause**: useEffect not responding to activeRole change
- **Check**: Verify useEffect dependency array includes [activeRole]
- **Fix**: Ensure AppSidebar.useEffect tracks activeRole changes

### Issue: Can still navigate to other role's pages
- **Cause**: RBAC check not running or not blocking
- **Check**: Verify console shows 🚫 Access DENIED
- **Fix**: Check if route is in publicPaths (should skip enforcement)

### Issue: User can't navigate back to /roles to switch roles again
- **Check**: /roles should be in publicPaths (skip RBAC)
- **Verify**: Line in Layout.tsx: `const publicPaths = ['/auth', '/access-denied', '/roles'];`
- **Fix**: Add /roles to publicPaths if missing

## Summary

The role context switcher implementation:
1. ✅ Switches active role when user clicks button
2. ✅ Immediately redirects to new role's landing page
3. ✅ Restricts all navigation to selected role's routes
4. ✅ Filters sidebar to show only selected role's menus
5. ✅ Blocks component access to unallowed roles
6. ✅ Persists role context across refreshes
7. ✅ Logs all decisions for debugging
8. ✅ Prevents escape from role context
9. ✅ Maintains user authentication while changing context
10. ✅ Fully functional role-based UI/UX context switching
