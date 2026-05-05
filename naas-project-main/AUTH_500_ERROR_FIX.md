# Authentication 500 Error - Fix Guide

## Problem
- 500 Error on `/api/auth/login/`
- "User not authenticated" errors in frontend
- Backend not responding properly

## Root Causes
1. **Migration conflict**: Two files named `0014_*` exist
2. **Auto-migration trying to apply during app startup** causing conflicts
3. **Signal import errors** if models not initialized

## Solution - Step-by-Step

### Step 1: Clean Up Migration Conflict (CRITICAL)

**DELETE THIS FILE:**
```
backend/api/migrations/0014_document_folder_structure.py
```

**Keep this file:**
```
backend/api/migrations/0017_document_folder_structure.py
```

### Step 2: Stop Backend Server
```bash
# Stop any running Django server
# In terminal: Ctrl+C
```

### Step 3: Run Migrations Manually
```bash
cd backend

# Check migration status
python manage.py showmigrations api

# Expected output should show:
# [ ] 0017_document_folder_structure (not applied yet)

# Apply the migration
python manage.py migrate api 0017

# Verify it applied
python manage.py showmigrations api
# Should show: [X] 0017_document_folder_structure
```

### Step 4: Verify Database
```bash
python manage.py shell

# Check if tables exist
from api.models import DocumentFolder, FolderPermission
print(DocumentFolder.objects.count())  # Should return 0 if no docs
print(FolderPermission.objects.count())  # Should return 0 if no perms

# If you get errors here, do NOT continue - fix the migration first
```

### Step 5: Restart Backend Server
```bash
python manage.py runserver 0.0.0.0:8000
```

### Step 6: Test Auth Endpoint
```bash
# In a new terminal, test without auth first
curl http://localhost:8000/api/users/me/ 
# Should return 401 Unauthorized (not 500)

# Test login
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123"}'
  
# Should return 200 or 401/404, but NOT 500
```

### Step 7: Clear Frontend Cache and Reload
```bash
# In browser:
# 1. Hard refresh: Ctrl+Shift+R (Windows/Linux) or Cmd+Shift+R (Mac)
# 2. Or F12 → Application → Storage → Clear All
# 3. Then reload page
```

## Troubleshooting

### If migrations still fail:

```bash
# Check for syntax errors in models
python manage.py check

# If you see errors, they'll be listed

# Try to see the actual SQL
python manage.py sqlmigrate api 0017
```

### If 500 error persists:

```bash
# Check server logs
tail -f backend/logs/django.log  # if logging is enabled

# Or run with verbose output
python manage.py runserver --debug

# Check for import errors
python -c "from api.models import DocumentFolder, FolderPermission; print('OK')"

# Check signals
python -c "from api.signals import *; print('Signals loaded')"
```

### If tables don't exist after migration:

```bash
# Try forcing the migration
python manage.py migrate api --run-syncdb

# Or delete the db and start fresh (development only!)
# rm db.sqlite3
# python manage.py migrate api
```

## Files Modified for This Fix

1. **backend/api/migrations/0017_document_folder_structure.py** - NEW (correct version)
2. **backend/api/signals.py** - MODIFIED (better error handling)
3. **backend/api/apps.py** - MODIFIED (disabled auto-migration)

## Delete This File

```
backend/api/migrations/0014_document_folder_structure.py
```

This file conflicts with:
```
backend/api/migrations/0014_add_store_poc_location_fields.py
```

## Verify Fix

After following all steps:

1. ✅ No 500 errors on `/api/auth/login/`
2. ✅ `python manage.py showmigrations api` shows 0017 as applied `[X]`
3. ✅ Frontend can login successfully
4. ✅ No console errors for "User not authenticated"

## If Still Not Working

Run this diagnostic script:

```bash
python manage.py shell <<EOF
from django.apps import apps
from django.core.management import call_command
from api.models import DocumentFolder, FolderPermission, Document

# Test 1: Can we import models?
print("✓ Models imported successfully")

# Test 2: Do tables exist?
try:
    DocumentFolder.objects.exist()
    print("✓ DocumentFolder table exists")
except:
    print("✗ DocumentFolder table MISSING")

try:
    FolderPermission.objects.exists()
    print("✓ FolderPermission table exists")
except:
    print("✗ FolderPermission table MISSING")

# Test 3: Can we access auth?
from api.models import CustomUser
print(f"✓ CustomUser table exists, {CustomUser.objects.count()} users")

# Test 4: Migrations applied?
call_command('showmigrations', 'api', verbosity=0)
EOF
```

## Quick Fix Command (All-in-One)

If everything else fails, try this in backend directory:

```bash
# Stop server first (Ctrl+C)

# Clean up migrations
rm backend/api/migrations/0014_document_folder_structure.py 2>/dev/null || true

# Apply migrations
python manage.py migrate api

# Check status
python manage.py showmigrations api 0017

# Restart
python manage.py runserver 0.0.0.0:8000
```

Then in frontend, clear browser cache and reload.

---

**Status**: Apply fixes 1-5, test with curl, clear browser cache, and try login again.
