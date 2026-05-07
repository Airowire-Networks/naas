# /roles Route Debugging Guide

## Issue Summary
The `/roles` page either redirects to dashboard or shows a blank page instead of rendering the RolesComponent with role switcher UI.

## Route Configuration ✅
- Route path: `roles` (nested under Layout, so full path is `/roles`)
- Component: `Roles` (NOT wrapped in ProtectedRoute)
- Position: **BEFORE** wildcard route `*` (correct specificity)
- Layout: Uses `<Layout />` which provides sidebar + Outlet

## Configuration Verified
1. ✅ `src/App.tsx` line 121: `/roles` route properly configured
2. ✅ `/roles` is in `publicPaths` array in `Layout.tsx` (skips RBAC enforcement)
3. ✅ `Roles.tsx` checks `user.role` (assigned role) - only Developer/Management can access
4. ✅ No ProtectedRoute wrapper on /roles route
5. ✅ Wildcard route is at the end (won't intercept /roles)

## Testing Instructions

### Step 1: Start Frontend Dev Server
```powershell
cd "c:\Users\BharatiSakri\Downloads\naas-project-main"
npm run dev
```

Expected output:
```
VITE v5.0.0  ready in 123 ms
➜  Local:   http://localhost:5173/
```

### Step 2: Open Browser Console
1. Open http://localhost:5173
2. Press F12 to open Developer Tools
3. Go to Console tab
4. Look for debug logs starting with 📍, 📄, 🎭, ✅, ⚠️, 🚫

### Step 3: Navigate to /roles
1. Log in as a **Developer** or **Management** user
   - Example: user with Developer role
2. Option A: Direct URL - type in address bar: `http://localhost:5173/roles`
3. Option B: Click "Roles" in sidebar menu (if visible)

### Step 4: Check Console Logs
Watch console for these debugging messages:

#### For Layout component:
```
📍 RBAC Check: pathname=/roles | isPublic=true | loading=false | user=true | activeRole=Developer
✅ Skipping RBAC check for public path: /roles
```

#### For Roles component:
```
🎭 Roles component mounted - user={...} | activeRole=Developer
🎭 Roles access check - user.role=Developer | hasAccess=true | allowedRoles=[Developer, Management]
📄 Displaying Roles page for assigned role: Developer
```

### Step 5: Expected UI
If working correctly, you should see:
- Sidebar on left
- Page title: "Roles & Access Control"
- Description text
- "Currently Active Role" display card (green border)
- Grid of 6 role cards (Engineering, Vendor, Developer, etc.)
- Info section explaining role switching
- Your account information at bottom

## Troubleshooting

### Issue: Still Redirects to Dashboard
Check console logs:
- If you don't see the 📄 message, Roles component is redirecting
- Check user.role value - if not Developer/Management, access is explicitly denied
- If you see ⚠️ message, check the reason

### Issue: Blank Page
- Check if `<Outlet />` in Layout is rendering
- Browser Network tab - is /roles being fetched? (should be automatic with Vite)
- Check F12 Console for any JavaScript errors
- Try hard refresh: Ctrl+Shift+R

### Issue: activeRole Not Set
- Check `localStorage` in DevTools (Application tab)
- Should have `activeRole` key set to your role
- If missing, check `useAuth` hook initialization

### Testing Different Roles

#### Test as Developer (should work):
```
Expected: Roles page displays
Console: "hasAccess=true"
```

#### Test as Finance (should be denied):
```
Expected: Redirect to /access-denied
Console: "hasAccess=false" + "Redirecting to /access-denied"
```

## Debug Checklist
- [ ] Frontend started with `npm run dev`
- [ ] Logged in as Developer or Management
- [ ] Direct navigation to http://localhost:5173/roles
- [ ] F12 console open and checked for logs
- [ ] No JavaScript errors in console
- [ ] Network tab shows /roles request succeeded (200)
- [ ] Sidebar renders on left side
- [ ] Roles component UI renders or redirects with reason

## Key Components Summary

### Layout.tsx
- **Purpose**: Universal route protection + RBAC enforcement
- **Logic**: Skips `/roles` via publicPaths check
- **Routes skipped**: /auth, /access-denied, /roles
- **File**: `src/components/Layout.tsx` lines 42-54

### Roles.tsx
- **Purpose**: Role switcher UI for Developer/Management
- **Access Control**: Checks `user.role` (assigned role only, not activeRole)
- **File**: `src/pages/Roles.tsx` lines 26-40

### App.tsx
- **Purpose**: Route configuration
- **Route**: Line 121 - `<Route path="roles" element={<Roles />} />`
- **Wildcard**: Line 124 - AFTER /roles (correct)

## Notes
- Role switching does NOT require re-authentication
- Only **assigned roles** (Developer/Management) can access /roles
- **Active role** can be switched and affects menu/page access
- Sidebar updates dynamically when active role changes
- /roles is a public path but still has its own access control
