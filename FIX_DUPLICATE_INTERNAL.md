# Fix: Duplicate "Internal" Folders - Step by Step

## Problem
- Sidebar shows multiple "Internal" entries
- Old folders were all named "Internal"
- Need to rename them to store names

## Solution

### Step 1: Run Database Cleanup
This renames old "Internal" folders to store names. Run this SQL against your database:

**Option A - Using Django Shell (Recommended):**
```powershell
cd backend
py manage.py shell
```

Then run:
```python
from api.models import DocumentFolder, Store

# Fix all old "Internal" folders
migrated = 0
for folder in DocumentFolder.objects.filter(folder_name='Internal', folder_type='internal', parent_folder=None):
    store = Store.objects.filter(store_code=folder.store_code).first()
    if store:
        folder.folder_name = store.store
        folder.folder_path = f'stores/{folder.store_code}/{store.store}'
        folder.save()
        print(f"✓ Migrated {folder.store_code}: {store.store}")
        migrated += 1

print(f"\n✓ Total migrated: {migrated}")
exit()
```

**Option B - Using SQL (If direct DB access):**
Run the file: `CLEANUP_INTERNAL_FOLDERS.sql`

### Step 2: Restart Backend Server
```powershell
cd backend
# Kill old process (if running)
Get-Process python | Stop-Process -Force
# Restart
py manage.py runserver
```

### Step 3: Refresh Frontend
```powershell
# In another terminal
cd naas-project-main
npm run dev
```

### Step 4: Verify in Browser
1. Go to Documents page
2. Look at sidebar - should show ONE "Internal" category (not duplicates)
3. Click Internal → should show store folders with proper names
4. No more empty "Internal" entries

## What Changed
- ✅ Old folders renamed from "Internal" → store names
- ✅ New stores will auto-create folders with store names
- ✅ Frontend groups by `folder_type='internal'` (not folder name)
- ✅ One "Internal" category in sidebar

## Expected Result
**Sidebar before:**
```
Internal         ← multiple entries!
Internal
Vendors
```

**Sidebar after:**
```
Internal (category - expandable)
  └─ (shows vendor folders when expanded)
Vendors
```

**When clicking Internal:**
```
Cards displayed:
- Store001
- Store002
- Manhattan Store
(Each is a clickable folder, not "Internal")
```
