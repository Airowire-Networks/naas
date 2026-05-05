# Role Context Switcher - Testing & Verification Guide

## Quick Start Testing

### 1. Start the Application
```bash
cd "c:\Users\BharatiSakri\Downloads\naas-project-main"
npm run dev
```

### 2. Open Browser Console
- Press F12 to open Developer Tools
- Go to the Console tab
- You'll see detailed logging of all role context switches

### 3. Test Role Switching

#### Test 1A: Switch Role (Developer User)
```
✓ Log in as Developer user
✓ Navigate to http://localhost:5173/roles
✓ Click "Switch to Engineering" button

Expected in console:
  🎯 ROLE CONTEXT SWITCH INITIATED
  🎯 From active role: Developer
  🎯 To new active role: Engineering
  
  🗺️ Route changed to: /engineering/my-heatmaps | Current active role: Engineering
  
  📍 RBAC Check:
     pathname= /engineering/my-heatmaps
     activeRole= Engineering
  ✅ Access GRANTED

Expected in UI:
  ✓ Page redirects to /engineering/my-heatmaps
  ✓ Sidebar shows only Engineering menu items
  ✓ "My Heatmaps" and "Device Configurations" visible
  ✓ Finance, Operations menus NOT visible
```

#### Test 1B: Verify Role Context Restriction
```
✓ Still active as Engineering role
✓ Try to navigate to /subscriptions (Finance page)

Method: Type in address bar: http://localhost:5173/subscriptions

Expected in console:
  🗺️ Route changed to: /subscriptions | Current active role: Engineering
  
  📍 RBAC Check:
     pathname= /subscriptions
     activeRole= Engineering
  
  🚫 Access DENIED:
     attempted path: /subscriptions
     reason: path not in Engineering role menu

Expected in UI:
  ✓ Page redirects to /access-denied
  ✓ Cannot navigate to Finance pages while in Engineering context
```

#### Test 2: Switch to Different Role (Finance)
```
✓ While in Engineering context, navigate back to /roles
  - Click on "Roles" in sidebar (if visible as Engineering menu)
  - Or type: http://localhost:5173/roles

✓ Click "Switch to Finance" button

Expected in console:
  🎯 ROLE CONTEXT SWITCH INITIATED
  🎯 From active role: Engineering
  🎯 To new active role: Finance
  
  🗺️ Route changed to: /subscriptions | Current active role: Finance
  
  ✅ Access GRANTED - Finance user accessing /subscriptions

Expected in UI:
  ✓ Page redirects to /subscriptions (Finance landing page)
  ✓ Sidebar updates to show Finance menus:
    - Subscriptions
    - Invoices
    - Documents
    - Profile
  ✓ Engineering menus now hidden
```

#### Test 3: Verify Context Switch is Immediate
```
✓ In Finance context, verify sidebar changed before navigation

Observation: Sidebar should update BEFORE page navigation completes

Check in console:
  🔄 Filtering sidebar menu for active role: Finance
  📺 Menu items loaded: 5 items for Finance
  
  (Then immediately after:)
  🗺️ Route changed to: /subscriptions | Current active role: Finance
```

#### Test 4: Try Unauthorized Navigation in Finance Context
```
✓ In Finance context (activeRole = Finance)
✓ Try to navigate to /stores (Operations page)

Method: 
  - Try clicking Stores in sidebar (should NOT be there)
  - Or type direct URL: http://localhost:5173/stores

Expected in console:
  🚫 Access DENIED:
     attempted path: /stores
     reason: path not in Finance role menu

Expected in UI:
  ✓ Page redirects to /access-denied
  ✓ Cannot access Operations pages
```

#### Test 5: Verify Sidebar Blocks UI-Level Access
```
✓ In Finance context
✓ Look at sidebar menu

Verification:
  ✓ "Stores" menu item should NOT be visible
  ✓ "My Heatmaps" should NOT be visible
  ✓ "Vendors" should NOT be visible
  ✓ Only Finance menu items visible:
    - Subscriptions
    - Invoices
    - Documents
    - Reports
    - Profile
```

#### Test 6: Page Refresh Preserves Role Context
```
✓ In Finance context at /subscriptions
✓ Press F5 to refresh page

Expected:
  ✓ Page stays at /subscriptions
  ✓ activeRole still shows Finance in console
  ✓ Sidebar still shows Finance menus
  ✓ Role context persists

Check localStorage:
  ✓ DevTools → Application → localStorage
  ✓ Key activeRole = "Finance"
```

#### Test 7: Test All 6 Roles
```
Repeat Tests 1-6 for each role:

1. Engineering:
   - Accessible pages: /engineering/my-heatmaps, /device-configurations
   - Blocked pages: /subscriptions, /stores
   
2. Vendor:
   - Accessible pages: /vendors, /vendors/overview, /vendors/board
   - Blocked pages: /subscriptions, /stores
   
3. Developer:
   - Accessible pages: ALL (full system access)
   - Blocked pages: NONE
   
4. Management:
   - Accessible pages: MOST pages
   - Blocked pages: Engineering-only pages (if Developer)
   
5. Finance:
   - Accessible pages: /subscriptions, /invoices, /reports
   - Blocked pages: /stores, /engineering
   
6. Operations:
   - Accessible pages: /stores, /inventory, /delivery
   - Blocked pages: /subscriptions, /engineering
```

## Console Logging Verification

### Key Logs to Look For

#### 1. Role Switch Initiated
```
🎯 ========================================
🎯 ROLE CONTEXT SWITCH INITIATED
🎯 From assigned role: [ORIGINAL_ROLE]
🎯 From active role: [CURRENT_ACTIVE_ROLE]
🎯 To new active role: [NEW_ROLE]
🎯 ========================================
🎯 Navigating to [NEW_ROLE] landing page: [URL]
🎯 After this navigation, only [NEW_ROLE] pages will be accessible
🎯 Sidebar will show only [NEW_ROLE] menu items
```

#### 2. Route Navigation
```
🗺️ Route changed to: [PATH] | Current active role: [ROLE]
```

#### 3. RBAC Access Check
```
📍 RBAC Check:
   pathname= [PATH]
   isPublic= [true/false]
   loading= false
   user= true
   activeRole= [ROLE]
   assignedRole= [ASSIGNED_ROLE]
```

#### 4. Access Granted
```
✅ Access GRANTED:
   active role: [ROLE]
   path: [PATH]
```

#### 5. Access Denied
```
🚫 Access DENIED:
   active role: [ROLE]
   attempted path: [PATH]
   reason: path not in [ROLE] role menu
```

#### 6. Sidebar Update
```
🔄 Filtering sidebar menu for active role: [ROLE]
📺 Menu items loaded: [COUNT] items for [ROLE]
```

#### 7. Protected Route Check
```
🔐 ProtectedRoute access check:
   Component requires: [REQUIRED_ROLES]
   User active role: [ACTIVE_ROLE]
   Access: GRANTED ✅ / DENIED ❌
```

## Expected Test Results Summary

| Test | Expected Result | Pass/Fail |
|------|-----------------|-----------|
| Switch role to Engineering | Navigates to /engineering/my-heatmaps | |
| Sidebar updates when role changes | Shows only Engineering menus | |
| Try to access Finance page from Eng | Redirects to /access-denied | |
| Sidebar doesn't show Finance menus | Finance items not visible | |
| Direct URL to /subscriptions | Blocked by RBAC | |
| Page refresh keeps role context | Stays in Finance mode | |
| Switch from Finance to Operations | Navigates to /stores | |
| All 6 roles switch successfully | Each role has correct landing page | |
| Console logs role context changes | All toggle messages appear | |
| Cannot escape role context | RBAC blocks all other routes | |

## Common Issues & Solutions

### Issue: Role Switch Doesn't Happen
**Check**:
1. Is the button clickable? (Should show "Switch to [Role]"
2. Check console for any JavaScript errors
3. Verify user is Developer or Management (others see "View Only")

**Fix**:
- Log in as Developer or Management user
- Clear browser cache (Ctrl+Shift+R)
- Try switching role again

### Issue: Sidebar Doesn't Update After Switch
**Check**:
1. Console should show: `🔄 Filtering sidebar menu for active role: [ROLE]`
2. Check if useEffect dependency includes `[activeRole]`
3. Look for console errors

**Fix**:
- Hard refresh (Ctrl+Shift+R)
- Check localStorage for activeRole value
- Verify AppSidebar.tsx includes activeRole in useEffect

### Issue: Can Still Access Other Role's Pages
**Check**:
1. Console should show 🚫 Access DENIED when trying
2. Verify Layout.tsx RBAC check is running
3. Check if route is in publicPaths (might bypass security)

**Fix**:
- Try direct URL: should redirect to /access-denied
- Check console for RBAC messages
- Verify /roles is NOT in route restrictions (it's a public switcher)

### Issue: Role Context Lost After Refresh
**Check**:
1. localStorage should have activeRole key
2. DevTools → Application → localStorage → activeRole
3. Should equal the role you switched to

**Fix**:
- Check useAuth.tsx has localStorage.setItem('activeRole', role)
- Verify localStorage isn't being cleared on page load
- Try role switch again and check localStorage

### Issue: All Roles Show Full Access
**Check**:
1. Is Developer role active?
2. Developer has access to ALL pages
3. To test restrictions, switch to Finance or Engineering

**Fix**:
- Switch to Finance role (has limited access)
- Try to navigate to /stores (should be blocked)
- This verifies RBAC is working

## Performance Verification

### Load Times
- [ ] Role switch navigation: < 500ms
- [ ] Sidebar update: < 200ms
- [ ] RBAC check: < 100ms
- [ ] Page render with new role: < 1s

### Console Performance
- [ ] No lag when switching roles
- [ ] Menu filters quickly update
- [ ] Navigation smooth and responsive

## Security Verification

### Role Isolation
- [ ] Finance user cannot access /stores
- [ ] Operations user cannot access /subscriptions
- [ ] Engineering user cannot access /vendors/overview
- [ ] All routes outside active role are blocked

### Page Refresh Security
- [ ] Role context maintained after refresh
- [ ] Cannot access other role's routes after refresh
- [ ] activeRole persisted in localStorage

### Context Switching Security
- [ ] Can only switch to authorized roles
- [ ] Active role never shows unrelated menu items
- [ ] Direct URL access blocked by RBAC
- [ ] No console errors about security

## Sign-Off Checklist

- [ ] All 6 roles can be switched to
- [ ] Each role has correct landing page
- [ ] Sidebar updates when role changes
- [ ] Cannot navigate outside active role
- [ ] Direct URLs are blocked by RBAC
- [ ] Role context persists on refresh
- [ ] Console shows detailed logging
- [ ] No JavaScript errors in console
- [ ] All Protected Route checks work
- [ ] Page redirects to /access-denied for unauthorized routes
- [ ] User can navigate back to /roles to switch again
- [ ] Performance is acceptable for switching
- [ ] UI is responsive and updates immediately

## Conclusion
If all tests pass, the role context switcher is working correctly and provides:
✓ Strict role-based context switching
✓ Dynamic sidebar menu filtering
✓ Route-level access control
✓ Component-level access control
✓ Persistent role context
✓ Secure authorization throughout
