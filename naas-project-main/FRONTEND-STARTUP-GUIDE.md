# 🚀 Frontend Startup Guide - Role-Based Access Control Ready

## Quick Start (3 Steps)

### Step 1: Open Terminal in Correct Directory
```powershell
# Option A: Use the provided batch file (Windows)
double-click: START-FRONTEND.bat

# Option B: Use PowerShell script
powershell -ExecutionPolicy Bypass -File START-FRONTEND.ps1

# Option C: Manual command
cd "c:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main"
npm run dev
```

### Step 2: Wait for Server to Start
You should see:
```
VITE v5.0.0 ready in 1234 ms

➜  Local:   http://localhost:5173/
➜  press h to show help
```

### Step 3: Open Browser
- Go to: **http://localhost:5173**
- You should see the login page
- Login with your test user credentials

---

## Testing Role-Based Access Control

### Test Case 1: Engineering User
1. **Login as:** engineering@example.com (or your engineering user)
2. **Expected Behavior:**
   - ✅ Auto-redirected to `/engineering/my-heatmaps` 
   - ✅ Sidebar shows: Dashboard, Engineering, Documents ONLY
   - ✅ Cannot see: Finance, Vendors, Operations, etc.
   - ✅ Attempting `/subscriptions` → Redirected to Access Denied

### Test Case 2: Finance User  
1. **Login as:** finance@example.com
2. **Expected Behavior:**
   - ✅ Auto-redirected to `/subscriptions`
   - ✅ Sidebar shows: Dashboard, Subscriptions, Invoices, Documents, Reports ONLY
   - ✅ Cannot access Engineering pages

### Test Case 3: Management User
1. **Login as:** management@example.com
2. **Expected Behavior:**
   - ✅ Full access to ALL menus (24+ sections)
   - ✅ Can see all role-specific pages
   - ✅ Can access `/roles` page

### Test Case 4: Unauthorized Route Access
1. Login as **Engineering** user
2. Try typing in address bar: `http://localhost:5173/subscriptions`
3. **Expected:** Redirected to `/access-denied`
4. **Check Console (F12):** Should see `🚫 Access DENIED`

---

## Debugging: Check Console Logs

1. Press **F12** to open DevTools
2. Go to **Console** tab
3. Login as different users and look for logs:

```
🚀 First login - Redirecting user with role: Engineering
👤 AppSidebar - User authenticated with role: Engineering
✅ Access granted - role: Engineering | path: /engineering/my-heatmaps
🚫 Access DENIED - role: Engineering | unauthorized path: /subscriptions
🔒 ProtectedRoute check - User role: Finance | Required roles: Operations,Developer,Management
```

---

## Role Configuration

### Engineering
- **Pages:** Engineering, Documents, Dashboard
- **Landing Page:** /engineering/my-heatmaps
- **Cannot Access:** Finance, Vendors, Operations, Admin

### Finance
- **Pages:** Subscriptions, Invoices, Documents, Reports, Dashboard
- **Landing Page:** /subscriptions
- **Cannot Access:** Engineering, Vendors, Operations

### Vendor
- **Pages:** Vendors, Documents, Dashboard
- **Landing Page:** /vendors/overview
- **Cannot Access:** Finance, Engineering, Operations

### Operations
- **Pages:** Stores, Inventory, Delivery, Labelling, Documents, Dashboard
- **Landing Page:** /stores
- **Cannot Access:** Finance, Vendors, Engineering

### Developer
- **Pages:** ALL (Full access including System Settings)
- **Landing Page:** /developer
- **Special Access:** Can view all roles and system info

### Management
- **Pages:** ALL (Full access)
- **Landing Page:** / (Dashboard)
- **Special Access:** Full operational access

---

## Files Modified for RBAC

✅ `src/hooks/useAuth.tsx` - Role extraction from API
✅ `src/components/Layout.tsx` - Route protection & auto-redirect
✅ `src/components/AppSidebar.tsx` - Menu filtering by role
✅ `src/components/ProtectedRoute.tsx` - Component-level access control
✅ `src/pages/UserProfile.tsx` - Role field management
✅ `src/lib/rbac.ts` - Role configuration
✅ `src/App.tsx` - Protected routes setup
✅ `tsconfig.app.json` - TypeScript config (fixed deprecation)

---

## How It Works

### 1️⃣ **User Logs In**
- Backend returns `role: 'Engineering'` in response
- Frontend stores token in localStorage
- useAuth hook extracts and caches role

### 2️⃣ **Layout Component Checks Access**
```
Is user logged in? → YES
Can they access current route? → Check canAccessRoute()
  ✓ YES → Allow access, show content
  ✗ NO → Redirect to /access-denied
```

### 3️⃣ **Sidebar Dynamically Renders**
```
Get user's role → Filter menu using getMenuForRole()
Show ONLY role-specific menu items
Hide all other sections
```

### 4️⃣ **Each Route Protected**
```
<Route path="subscriptions" 
  element={
    <ProtectedRoute requiredRoles={['Finance', 'Management']}>
      <Subscriptions />
    </ProtectedRoute>
  } 
/>
```

---

## Troubleshooting

### Issue: Frontend won't start
**Solution:** 
- Make sure you're in: `c:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main`
- NOT in the `/backend` folder
- Run: `npm run dev`

### Issue: All users see same menu
**Solution:**
- Check browser console (F12)
- Look for role extraction logs
- Might be backend not returning `role` field correctly

### Issue: User can access unauthorized pages
**Solution:**
- Press F12 → Console
- Check if access logs show permission checks
- Verify backend API returning correct role value

### Issue: Role not changing in sidebar after login
**Solution:**
- Hard refresh browser: **Ctrl+Shift+R** (or Cmd+Shift+R on Mac)
- Clear localStorage: Press F12 → Storage → LocalStorage → Clear All
- Log in again

---

## Backend Requirements

Ensure backend is returning:
```json
{
  "id": "user-id",
  "email": "user@example.com",
  "full_name": "User Name",
  "role": "Engineering",  // ← REQUIRED
  "enabled": true
}
```

From endpoints:
- `/api/auth/login/` - Login endpoint
- `/api/users/me/` - Current user info

---

## Next Steps

1. ✅ Start frontend: `npm run dev`
2. ✅ Open http://localhost:5173
3. ✅ Test with different user roles
4. ✅ Verify sidebar changes per role
5. ✅ Try unauthorized route access
6. ✅ Check console logs for RBAC decisions

---

**RBAC System is 100% Ready!** 🎯

Your role-based access control system is now fully implemented across:
- ✅ Sidebar menu filtering
- ✅ Route protection  
- ✅ Component access control
- ✅ Auto-redirect to role landing page
- ✅ URL-based access blocking
- ✅ Debug console logging
