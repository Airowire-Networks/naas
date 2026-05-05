# Document Folder Management System - Deployment & Testing Guide

## Quick Start Checklist

- [ ] Backend code compiled without errors
- [ ] Database migration created (0014_document_folder_structure.py)
- [ ] Signal handlers registered (apps.py imports signals)
- [ ] API routes registered (urls.py includes new ViewSets)
- [ ] Frontend components defined
- [ ] Environment configured

---

## Phase 1: Backend Deployment

### Step 1.1: Code Verification

**Check files exist:**
```bash
# Backend files
✓ backend/api/models.py - Contains DocumentFolder, Document (updated), FolderPermission
✓ backend/api/views.py - Contains DocumentFolderViewSet, FolderPermissionViewSet, utility functions
✓ backend/api/serializers.py - Contains DocumentFolderSerializer, FolderPermissionSerializer
✓ backend/api/urls.py - Routes registered for document-folders, folder-permissions
✓ backend/api/signals.py - Signal handlers for auto-creation
✓ backend/api/apps.py - Imports signals in ready()
```

**Verify compilation:**
```bash
cd backend
python manage.py check
# Expected output: System check identified no issues (0 silenced).
```

### Step 1.2: Run Database Migration

```bash
# Create migration (normally auto-created with makemigrations)
python manage.py makemigrations api

# Apply migration
python manage.py migrate api

# Verify migration applied
python manage.py showmigrations api
# Expected: [X] 0014_document_folder_structure
```

### Step 1.3: Test Backend Endpoints

**Terminal 1 - Start Django server:**
```bash
cd backend
python manage.py runserver 8000
# Expected: Starting development server at http://127.0.0.1:8000/
```

**Terminal 2 - Run API tests:**

#### Test 1: Create Store (Trigger Auto-Folder Creation)
```bash
curl -X POST http://localhost:8000/api/stores/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "store_code": "TEST-DEPLOY",
    "store_name": "Deployment Test Store",
    "location": "Test Location"
  }'

# Expected Response: 201 Created
# Check logs: "✓ Document folder structure created for store TEST-DEPLOY"
```

#### Test 2: List Document Folders
```bash
curl -X GET 'http://localhost:8000/api/document-folders/?store_code=TEST-DEPLOY' \
  -H "Authorization: Bearer YOUR_TOKEN"

# Expected Response: 200 OK with array containing:
# - Internal folder
# - Vendors folder
```

#### Test 3: Check Folder Permissions
```bash
# First, get the Internal folder ID from previous response, then:
curl -X GET 'http://localhost:8000/api/folder-permissions/check_permission/?folder_id=INTERNAL_FOLDER_ID&permission=edit' \
  -H "Authorization: Bearer YOUR_TOKEN"

# Expected Response: 200 OK with: { "has_permission": true/false }
```

#### Test 4: Upload Document to Folder
```bash
curl -X POST http://localhost:8000/api/documents/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@/path/to/test.pdf" \
  -F "store_code=TEST-DEPLOY" \
  -F "folder_id=INTERNAL_FOLDER_ID" \
  -F "document_type=internal"

# Expected Response: 201 Created with document object including folder_id
```

#### Test 5: Permission Denied (403 Forbidden)
```bash
# Create another store and try to upload to its Internal folder with unauthorized user
# Expected Response: 403 Forbidden with error message
```

### Step 1.4: Database Verification

```bash
# Connect to SQLite/PostgreSQL
python manage.py shell

# Verify tables created
from api.models import DocumentFolder, FolderPermission
DocumentFolder.objects.count()  # Should show folders created
FolderPermission.objects.count()  # Should show permissions set

# Check specific store
store_folders = DocumentFolder.objects.filter(store_code='TEST-DEPLOY')
for folder in store_folders:
    print(f"{folder.folder_name}: {folder.permissions.count()} permissions")

# Expected output:
# Internal: 3 permissions (engineering: edit, project_manager: edit, admin: admin)
# Vendors: 1 permission (admin: admin)
```

---

## Phase 2: Permission Testing

### Test Matrix

Create test users with different roles and verify permission enforcement:

```bash
# Terminal - Create test users
python manage.py shell

from api.models import CustomUser
users = {
    'engineering_user': CustomUser.objects.create_user(
        'eng@test.com', password='test123', user_type='engineering'
    ),
    'vendor_user': CustomUser.objects.create_user(
        'vendor@test.com', password='test123', user_type='vendors'
    ),
    'admin_user': CustomUser.objects.create_user(
        'admin@test.com', password='test123', is_staff=True, is_superuser=True
    ),
}
```

### Test Case 1: Engineering User - Internal Folder Access

| Operation | Expected | Result |
|-----------|----------|--------|
| View Internal folder | ✓ 200 OK | Wait for test |
| List documents in Internal | ✓ 200 OK | Wait for test |
| Upload to Internal | ✓ 201 Created | Wait for test |
| View Vendors parent | ✗ 403 Forbidden (optional filtering) | Wait for test |
| Upload to Vendors/ISP | ✗ 403 Forbidden | Wait for test |

```bash
# Login as engineering user
ENGINEERING_TOKEN=[login response token]

# Upload to Internal folder - Should succeed
curl -X POST http://localhost:8000/api/documents/ \
  -H "Authorization: Bearer $ENGINEERING_TOKEN" \
  -F "file=@test.pdf" \
  -F "store_code=TEST-DEPLOY" \
  -F "folder_id=INTERNAL_ID" \
  -F "document_type=internal"

# Expected: 201 Created ✓

# Try to upload to Vendors/ISP - Should fail
curl -X POST http://localhost:8000/api/documents/ \
  -H "Authorization: Bearer $ENGINEERING_TOKEN" \
  -F "file=@test.pdf" \
  -F "store_code=TEST-DEPLOY" \
  -F "folder_id=ISP_FOLDER_ID" \
  -F "document_type=isp"

# Expected: 403 Forbidden ✓
```

### Test Case 2: Vendor User - Own Folder Access

```bash
# First, create vendor in system
python manage.py shell
from api.models import Vendor
vendor = Vendor.objects.create(
    store_code='TEST-DEPLOY',
    vendor_name='ISP Provider',
    vendor_type='ISP'
)
# This should trigger signal: "✓ Vendor folder created: TEST-DEPLOY/Vendors/ISP"

# Login as vendor user
VENDOR_TOKEN=[login response token]

# Try to upload to Internal - Should be denied
curl -X POST http://localhost:8000/api/documents/ \
  -H "Authorization: Bearer $VENDOR_TOKEN" \
  -F "file=@test.pdf" \
  -F "store_code=TEST-DEPLOY" \
  -F "folder_id=INTERNAL_ID"

# Expected: 403 Forbidden ✓

# Upload to own vendor folder - Should succeed
curl -X POST http://localhost:8000/api/documents/ \
  -H "Authorization: Bearer $VENDOR_TOKEN" \
  -F "file=@invoice.pdf" \
  -F "store_code=TEST-DEPLOY" \
  -F "folder_id=ISP_FOLDER_ID" \
  -F "document_type=isp"

# Expected: 201 Created ✓
```

### Test Case 3: Admin User - Full Access

```bash
# Login as admin user
ADMIN_TOKEN=[login response token]

# Can access any folder, any operation
curl -X POST http://localhost:8000/api/documents/ \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -F "file=@any-file.pdf" \
  -F "store_code=TEST-DEPLOY" \
  -F "folder_id=ANY_FOLDER_ID"

# Expected: 201 Created ✓

# Can manage permissions
curl -X POST http://localhost:8000/api/folder-permissions/ \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "folder": FOLDER_ID,
    "user_type": "operations",
    "permission": "view"
  }'

# Expected: 201 Created ✓
```

---

## Phase 3: Signal Testing

### Test Auto-Folder Creation on Store Creation

```python
# Shell test
from api.models import Store, DocumentFolder

# Before: Count folders
before = DocumentFolder.objects.count()

# Create new store
store = Store.objects.create(
    store_code='SIGNAL-TEST',
    store_name='Signal Test Store',
    location='Test'
)

# After: Count folders (should increase by 2)
after = DocumentFolder.objects.count()

assert after == before + 2, f"Expected 2 new folders, got {after - before}"
print("✓ Store signal test passed")

# Verify folder details
internal = DocumentFolder.objects.get(
    store_code='SIGNAL-TEST',
    folder_name='Internal'
)
assert internal.folder_path == 'stores/SIGNAL-TEST/Internal'
assert internal.permissions.count() == 3  # engineering, project_manager, admin
print("✓ Internal folder signal test passed")

vendors = DocumentFolder.objects.get(
    store_code='SIGNAL-TEST',
    folder_name='Vendors'
)
assert vendors.permissions.count() == 1  # admin only
print("✓ Vendors folder signal test passed")
```

### Test Auto-Folder Creation on Vendor Creation

```python
# Shell test
from api.models import Vendor, DocumentFolder

# Get Vendors parent folder
vendors_parent = DocumentFolder.objects.get(
    store_code='SIGNAL-TEST',
    folder_name='Vendors',
    parent_folder=None
)

# Create vendor
vendor = Vendor.objects.create(
    store_code='SIGNAL-TEST',
    vendor_name='Test ISP',
    vendor_type='ISP'
)

# Check vendor folder was created
isp_folder = DocumentFolder.objects.get(
    store_code='SIGNAL-TEST',
    folder_name='ISP',
    parent_folder=vendors_parent
)

assert isp_folder.folder_path == 'stores/SIGNAL-TEST/Vendors/ISP'
assert isp_folder.vendor_type == 'ISP'
assert isp_folder.permissions.get(user_type='isp').permission == 'edit'
print("✓ Vendor folder signal test passed")
```

---

## Phase 4: Error Handling Tests

### Test 401 - No Token

```bash
curl -X GET http://localhost:8000/api/document-folders/?store_code=TEST-DEPLOY

# Expected: 401 Unauthorized
# Response: {"detail":"Authentication credentials were not provided."}
```

### Test 401 - Invalid Token

```bash
curl -X GET 'http://localhost:8000/api/document-folders/?store_code=TEST-DEPLOY' \
  -H "Authorization: Bearer INVALID_TOKEN"

# Expected: 401 Unauthorized
# Response: {"detail":"Invalid token."}
```

### Test 403 - Insufficient Permission

```bash
# As vendor user trying to delete Internal folder
curl -X DELETE 'http://localhost:8000/api/document-folders/INTERNAL_ID/' \
  -H "Authorization: Bearer $VENDOR_TOKEN"

# Expected: 403 Forbidden (no delete permission)
```

### Test 404 - Folder Not Found

```bash
curl -X GET 'http://localhost:8000/api/document-folders/999999/' \
  -H "Authorization: Bearer $TOKEN"

# Expected: 404 Not Found
# Response: {"detail":"Not found."}
```

### Test 400 - Bad Request

```bash
# Missing required field
curl -X POST http://localhost:8000/api/document-folders/ \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "folder_name": "Test"
    # Missing: store_code
  }'

# Expected: 400 Bad Request
# Response: {"store_code":["This field is required."]}
```

---

## Phase 5: Frontend Integration Testing

### Setup Environment

```bash
# Frontend dependencies
cd frontend
npm install

# Start development server
npm start
# Expected: Running on http://localhost:3000
```

### Test 1: Browse Folder Hierarchy

1. Navigate to `/store/TEST-DEPLOY/documents`
2. Verify folder tree shows:
   - [ ] Internal folder (with lock icon if no permission)
   - [ ] Vendors parent folder
   - [ ] Expandable subfolders when present
3. Click Internal → should display folder contents
4. Verify breadcrumb: `TEST-DEPLOY > Internal`

### Test 2: Upload Document

1. Select Internal folder
2. Click "Upload Document" button
3. Verify dialog displays:
   - [ ] File input with drag-and-drop
   - [ ] Folder dropdown (pre-selected Internal)
   - [ ] Document type selector
4. Select test PDF file (< 100MB)
5. Click Upload
6. Verify:
   - [ ] Progress bar shows upload progress
   - [ ] Success message after upload
   - [ ] Document appears in list immediately

### Test 3: Permission-Based Visibility

1. Login as Vendor user
2. Navigate to Documents
3. Verify only accessible folders visible:
   - [ ] Vendors parent visible
   - [ ] ISP folder visible
   - [ ] Internal folder hidden (or greyed out)
4. Try to access Internal directly:
   - Should show "Permission Denied" message

### Test 4: Role-Based Actions

| Role | Can Upload | Can Delete | Can Share | Can Manage Permissions |
|------|-----------|-----------|----------|----------------------|
| engineering | ✓ Internal | ✓ internal | TBD | ✗ |
| vendors | ✓ own | ✓ own | ✓ own | ✗ |
| admin | ✓ all | ✓ all | ✓ all | ✓ |
| finance | ✗ | ✗ | ✗ | ✗ |

---

## Phase 6: Performance Testing

### Load Test: Large Folder Structure

```bash
# Create deep folder hierarchy (10 levels)
python manage.py shell

from api.models import DocumentFolder, Store

store = Store.objects.get(store_code='TEST-DEPLOY')
parent = DocumentFolder.objects.get(store_code='TEST-DEPLOY', folder_name='Internal')

for i in range(10):
    parent, _ = DocumentFolder.objects.get_or_create(
        store_code='TEST-DEPLOY',
        folder_name=f'Level-{i}',
        parent_folder=parent,
        defaults={
            'folder_path': f'stores/TEST-DEPLOY/Internal/Level-0/..../Level-{i}',
            'folder_type': 'other'
        }
    )

# Time folder list API call
import time
start = time.time()
DocumentFolder.objects.select_related('parent_folder').filter(store_code='TEST-DEPLOY')
end = time.time()

print(f"Folder query time: {end - start:.2f}s")
# Expected: < 0.1s even with 100+ folders
```

### Load Test: Large Document List

```bash
# Add 1000 documents to folder
python manage.py shell

from api.models import Document, DocumentFolder, CustomUser

folder = DocumentFolder.objects.get(folder_name='Internal')
user = CustomUser.objects.first()

for i in range(1000):
    Document.objects.create(
        file_name=f'document_{i}.pdf',
        file_url=f'/media/doc_{i}.pdf',
        store_code=folder.store_code,
        folder=folder,
        uploaded_by=user,
        file_size=1024000
    )

# Test pagination endpoint
# GET /api/documents/?folder_id=ID&page=1&page_size=20

# Expected: Response time < 500ms
```

---

## Common Issues & Troubleshooting

### Issue 1: Signal Not Creating Folders on Store Creation

**Symptom**: Store created but folders not appearing

**Solution**:
1. Verify apps.py imports signals in ready()
2. Check signals.py syntax (no import errors)
3. Restart Django server
4. Check database logs: `store.signal_errors` (if logging enabled)

```python
# Debug in shell
from django.db.models.signals import post_save
from api.signals import create_store_document_folders

# Manually trigger
from api.models import Store
store = Store.objects.get(store_code='TEST-DEPLOY')
create_store_document_folders(Store, instance=store, created=True)
```

### Issue 2: Permission Check Always Returns False

**Symptom**: User can't upload to any folder (always 403)

**Solution**:
1. Verify user_type is set correctly: `user.profile.role` or `user.user_type`
2. Check FolderPermission table has correct user_type values
3. Verify permission hierarchy in `check_folder_permission()`:

```python
from api.views import check_folder_permission
from api.models import CustomUser, DocumentFolder

user = CustomUser.objects.get(username='test_user')
folder = DocumentFolder.objects.first()

result = check_folder_permission(user, folder, 'edit')
print(f"Has permission: {result}")

# If False, debug:
print(f"User type: {user.user_type or user.profile.role}")
perm = folder.permissions.filter(user_type=user.user_type).first()
print(f"Folder permission: {perm}")
```

### Issue 3: API Endpoint Not Found (404)

**Symptom**: `GET /api/document-folders/` returns 404

**Solution**:
1. Verify urls.py has router registration:
   ```python
   router.register(r'document-folders', views.DocumentFolderViewSet, basename='document-folder')
   ```
2. Restart Django server after url changes
3. Test endpoint: `curl http://localhost:8000/api/`
   Should list all registered endpoints

### Issue 4: Migration Conflicts

**Symptom**: `sqlalchemy.exc.IntegrityError` when running migration

**Solution**:
```bash
# Check migration status
python manage.py showmigrations api

# If migration stuck, rollback and try again
python manage.py migrate api 0013_previous_migration
python manage.py migrate api 0014_document_folder_structure

# If still fails, check for duplicate data
python manage.py dbshell
SELECT COUNT(*) FROM api_documentfolder;
```

---

## Verification Checklist

### Backend Ready
- [ ] All files compiled without errors (`python manage.py check`)
- [ ] Migration applied successfully
- [ ] Signal handlers working (folders created on store creation)
- [ ] All API endpoints return correct status codes
- [ ] Permission system working (403/200 as expected)
- [ ] Error handling working (401/404/400 responses)

### Frontend Ready
- [ ] Components created and styled
- [ ] API calls working with authentication
- [ ] Folder tree displays hierarchy
- [ ] Upload dialog functional
- [ ] Permission-based UI updates working
- [ ] Error messages display correctly

### Tests Passing
- [ ] Backend unit tests passing
- [ ] Frontend component tests passing
- [ ] Integration tests passing (API + UI)
- [ ] Permission matrix tests passing
- [ ] Performance tests acceptable

### Documentation Complete
- [ ] System overview documented
- [ ] API endpoints documented
- [ ] Deployment steps verified
- [ ] Troubleshooting guide created
- [ ] User guide ready for UAT

---

## Deployment Commands Summary

```bash
# Complete backend deployment sequence
cd backend

# 1. Verify code
python manage.py check

# 2. Create and apply migration
python manage.py makemigrations api
python manage.py migrate api

# 3. Run tests
python manage.py test api

# 4. Start server
python manage.py runserver

# 5. Create superuser if needed
#python manage.py createsuperuser

# Frontend deployment
cd ../frontend

# 1. Install dependencies
npm install

# 2. Build for production
npm run build

# 3. Start dev server (for testing)
npm start
```

---

## Success Criteria

- ✅ Store creation auto-creates internal and vendors folders
- ✅ Vendor creation auto-creates vendor-specific subfolders
- ✅ Users can upload documents to accessible folders
- ✅ Users cannot upload to restricted folders (403 returned)
- ✅ Permission checks work for all roles
- ✅ Documents organized by folder in file system
- ✅ API responses include correct status codes
- ✅ Frontend displays folder hierarchy with permissions
- ✅ All error cases handled gracefully
- ✅ Performance meets requirements (< 500ms API calls)

---

**Ready for User Acceptance Testing (UAT)** when all items checked!
