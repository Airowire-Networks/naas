# Database Migration - Apply Now

## Status ✅
Backend is now loading correctly! Just need to apply the database migration.

## Error
```
django.db.utils.OperationalError: no such column: api_document.folder_id
```

## Cause
The migration file exists (`0017_document_folder_structure.py`) but hasn't been applied to the database yet.

## Quick Fix

### Step 1: Stop Backend Server
Press `Ctrl+C` in the terminal running `py manage.py runserver`

### Step 2: Apply Migration
```bash
cd backend
python manage.py migrate api
```

Expected output:
```
Running migrations:
  Applying api.0014_document_folder_structure... OK
  Applying api.0015_add_store_folder_path... OK
  Applying api.0016_add_config_status_fields... OK
  Applying api.0017_document_folder_structure... OK
Operations to perform:
  Apply all migrations: ...
```

### Step 3: Restart Backend
```bash
python manage.py runserver
```

Expected output:
```
Performing system checks...
System check identified no issues (0 silenced).
Started development server at http://127.0.0.1:8000/
```

### Step 4: Test API
In browser, Documents page should now load without errors.

## What the Migration Does

Creates three pieces:

1. **DocumentFolder table**
   - store_code: Link to store
   - folder_name: Display name
   - folder_type: internal, vendor, isp, passive, other
   - folder_path: Full path like "stores/STORE-001/Internal"
   - parent_folder: Self-reference for hierarchy
   - vendor_type: For vendor-specific folders
   - created_at: Timestamp

2. **FolderPermission table**
   - folder: FK to DocumentFolder
   - user_type: Role (admin, engineering, vendors, etc.)
   - permission: view, edit, admin

3. **Document table changes**
   - folder: NEW FK to DocumentFolder (nullable)
   - document_type: NEW field for categorization

## Verify Migration Applied

```bash
python manage.py showmigrations api
```

Look for:
```
[X] 0017_document_folder_structure ✓ (should be checked)
```

## If Migration Fails

### Option 1: Check for errors
```bash
python manage.py migrate api 0017 --verbosity=2
```

### Option 2: Clear all data (development only!)
```bash
# WARNING: This deletes everything!
rm db.sqlite3
python manage.py migrate api
```

Then you'll need to create a new superuser:
```bash
python manage.py createsuperuser
```

## After Migration

1. ✅ Backend runs without errors
2. ✅ /api/documents/ returns data (not 500 error)
3. ✅ Frontend Documents page loads
4. ✅ Folder management system ready

---

**Next**: Run `python manage.py migrate api` then restart server
