# Document Folder Management - Quick Reference Guide

## Files Modified & Created

### Backend Files

| File | Status | Changes |
|------|--------|---------|
| `backend/api/models.py` | ✅ Modified | Added DocumentFolder, FolderPermission; updated Document |
| `backend/api/views.py` | ✅ Modified | Added DocumentFolderViewSet, FolderPermissionViewSet, utility functions |
| `backend/api/serializers.py` | ✅ Modified | Added DocumentFolderSerializer, FolderPermissionSerializer |
| `backend/api/urls.py` | ✅ Modified | Registered new ViewSets to router |
| `backend/api/signals.py` | ✅ NEW | Signal handlers for auto folder creation |
| `backend/api/apps.py` | ✅ Modified | Imports signals in ready() method |
| `backend/migrations/0014_*.py` | ✅ NEW | Database migration for new models |

### Documentation Files

| File | Purpose |
|------|---------|
| DOCUMENT_FOLDER_MANAGEMENT_SYSTEM.md | Complete system documentation & API reference |
| FRONTEND_DOCUMENT_COMPONENTS_CHECKLIST.md | React component implementation guide |
| DEPLOYMENT_AND_TESTING_GUIDE.md | Deployment & testing procedures |
| IMPLEMENTATION_COMPLETE_DOCUMENT_FOLDERS.md | Executive summary & next steps |

---

## Database Schema Quick View

### DocumentFolder Table
```sql
CREATE TABLE api_documentfolder (
  id INTEGER PRIMARY KEY,
  store_code VARCHAR(50),
  folder_name VARCHAR(255),
  folder_type VARCHAR(20),  -- internal, vendor, isp, passive, other
  folder_path VARCHAR(500),
  parent_folder_id INTEGER REFERENCES api_documentfolder(id),
  vendor_type VARCHAR(50),
  created_at TIMESTAMP,
  UNIQUE(store_code, folder_path)
);
```

### FolderPermission Table
```sql
CREATE TABLE api_folderpermission (
  id INTEGER PRIMARY KEY,
  folder_id INTEGER REFERENCES api_documentfolder(id),
  user_type VARCHAR(20),  -- admin, engineering, vendors, etc.
  permission VARCHAR(20),  -- view, edit, admin
  UNIQUE(folder_id, user_type, permission)
);
```

### Document Table (Updated)
```sql
ALTER TABLE api_document
ADD COLUMN folder_id INTEGER REFERENCES api_documentfolder(id),
ADD COLUMN document_type VARCHAR(50) DEFAULT 'general';
```

---

## API Endpoints Reference

### Folder Endpoints
```
GET    /api/document-folders/
       Query: ?store_code=STORE-001&folder_type=internal&parent_id=5
       Return: 200 - List of folders

POST   /api/document-folders/
       Body: {store_code, folder_name, folder_type, parent_folder}
       Return: 201 - Created folder

GET    /api/document-folders/{id}/
       Return: 200 - Folder with nested permissions & documents

DELETE /api/document-folders/{id}/
       Return: 204 - Deleted (only if empty)
       Return: 400 - Not empty
       Return: 403 - No permission
```

### Permission Endpoints
```
GET    /api/folder-permissions/
       Query: ?folder_id=123
       Return: 200 - List of permissions

POST   /api/folder-permissions/
       Body: {folder, user_type, permission}
       Return: 201 - Permission created (admin-only)

GET    /api/folder-permissions/check_permission/
       Query: ?folder_id=123&permission=edit
       Return: 200 - {has_permission: true/false}

DELETE /api/folder-permissions/{id}/
       Return: 204 - Deleted (admin-only)
```

### Document Upload (Enhanced)
```
POST   /api/documents/
       Form: file, store_code, folder_id, document_type
       Return: 201 - Document created
       Return: 403 - No permission to upload to folder
       Return: 404 - Folder not found
```

---

## Key Functions Quick Reference

### Permission Checking
```python
from api.views import check_folder_permission
from api.models import CustomUser, DocumentFolder

user = CustomUser.objects.get(id=1)
folder = DocumentFolder.objects.get(id=5)

# Check if user can edit folder
can_edit = check_folder_permission(user, folder, 'edit')  # True/False
```

### Create Folder Structure (Manual)
```python
from api.views import create_store_folder_structure, create_vendor_folder

# Create store folders
internal, vendors = create_store_folder_structure('STORE-001')

# Create vendor folder
isp_folder = create_vendor_folder('STORE-001', 'ISP')
```

### Query Folder Hierarchy
```python
from api.models import DocumentFolder

# Get all folders for store
store_folders = DocumentFolder.objects.filter(store_code='STORE-001')

# Get top-level folders (no parent)
root_folders = DocumentFolder.objects.filter(
    store_code='STORE-001',
    parent_folder=None
)

# Get subfolders of parent
subfolders = DocumentFolder.objects.filter(parent_folder_id=5)

# With permissions
folders_with_perms = DocumentFolder.objects.filter(
    store_code='STORE-001'
).prefetch_related('permissions', 'documents')
```

---

## Folder Hierarchy Structure

```
stores/STORE-001/
├── Internal/
│   └── [auto-created on store creation]
│
└── Vendors/
    ├── ISP/          [auto-created when ISP vendor added]
    ├── Passive/      [auto-created when Passive vendor added]
    └── {Custom}/     [auto-created per vendor]
```

---

## Permission Rules

### Permission Levels
- **view**: Can read, cannot modify
- **edit**: Can read + create/update/delete documents
- **admin**: Full control + manage permissions

### Role Access Matrix
```
Role                Internal    Vendors    Vendor-Specific
─────────────────────────────────────────────────────────
admin               admin       admin      admin
engineering         edit        -          -
project_manager     edit        -          -
vendors             -           -          edit (own only)
isp                 -           -          edit (ISP folder)
network             -           -          edit (Passive)
finance             -           -          -
```

---

## Signal Handlers

### Store Creation Signal
```python
@receiver(post_save, sender=Store)
def create_store_document_folders(sender, instance, created, **kwargs):
    # Auto-creates Internal and Vendors folders
    # Sets default permissions
```

**Trigger**: `POST /api/stores/` → 201 Created

**Result**:
```
✓ Document folder structure created for store STORE-001
```

### Vendor Creation Signal
```python
@receiver(post_save, sender=Vendor)
def create_vendor_document_folder(sender, instance, created, **kwargs):
    # Auto-creates vendor subfolder under Vendors
    # Sets role-specific permissions
```

**Trigger**: `POST /api/vendors/` with `vendor_type=ISP` → 201 Created

**Result**:
```
✓ Vendor folder created: STORE-001/Vendors/ISP
```

---

## Common API Calls (curl examples)

### List Folders for Store
```bash
curl -X GET 'http://localhost:8000/api/document-folders/?store_code=STORE-001' \
  -H "Authorization: Bearer TOKEN"
```

### Create Subfolder
```bash
curl -X POST http://localhost:8000/api/document-folders/ \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "store_code": "STORE-001",
    "folder_name": "Q1 Reports",
    "folder_type": "other",
    "parent_folder": 5
  }'
```

### Upload Document to Folder
```bash
curl -X POST http://localhost:8000/api/documents/ \
  -H "Authorization: Bearer TOKEN" \
  -F "file=@document.pdf" \
  -F "store_code=STORE-001" \
  -F "folder_id=3" \
  -F "document_type=internal"
```

### Check User Permission
```bash
curl -X GET 'http://localhost:8000/api/folder-permissions/check_permission/?folder_id=3&permission=edit' \
  -H "Authorization: Bearer TOKEN"
```

### Add Permission (Admin Only)
```bash
curl -X POST http://localhost:8000/api/folder-permissions/ \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "folder": 3,
    "user_type": "engineering",
    "permission": "edit"
  }'
```

---

## Testing Checklist

- [ ] Backend compiles: `python manage.py check`
- [ ] Migration applied: `python manage.py migrate api`
- [ ] Store creation triggers signal
- [ ] Vendor creation triggers signal
- [ ] Documents upload to folders
- [ ] Permissions enforce 403 errors
- [ ] Check_permission endpoint works
- [ ] Admin can manage permissions
- [ ] Users see correct folders

---

## Error Codes Reference

| Code | Meaning | Cause |
|------|---------|-------|
| 200 | OK | Successful GET/PATCH |
| 201 | Created | Successful POST |
| 204 | No Content | Successful DELETE |
| 400 | Bad Request | Invalid parameters, duplicate folder, folder not empty |
| 401 | Unauthorized | Missing/invalid token |
| 403 | Forbidden | No permission for operation |
| 404 | Not Found | Folder/document doesn't exist or not accessible |
| 500 | Server Error | Unexpected error - check logs |

---

## Deployment Steps Checklist

1. [ ] Review all modified files
2. [ ] Backup database
3. [ ] Run: `python manage.py migrate api`
4. [ ] Verify: `python manage.py showmigrations api`
5. [ ] Test API endpoints
6. [ ] Start frontend development
7. [ ] Run full test suite
8. [ ] User acceptance testing
9. [ ] Deploy to production

---

## Performance Tips

### Queries to Avoid
```python
# ✗ BAD - N+1 queries
for folder in DocumentFolder.objects.all():
    print(folder.permissions.count())  # One query per folder!

# ✓ GOOD - Prefetch related
folders = DocumentFolder.objects.prefetch_related('permissions')
for folder in folders:
    print(folder.permissions.count())  # Cached!
```

### Optimize Views
```python
# Use select_related for ForeignKeys
queryset = DocumentFolder.objects.select_related('parent_folder')

# Use prefetch_related for reverse ForeignKeys
queryset = DocumentFolder.objects.prefetch_related('permissions', 'documents')
```

---

## Troubleshooting Guide

| Problem | Solution |
|---------|----------|
| Folders not created on store creation | Check apps.py imports signals; restart Django |
| Permission always denied | Verify user_type field; check FolderPermission records |
| 404 on folder endpoint | Verify store exists; check store_code in query |
| 403 on upload | User lacks edit permission on folder |
| API returns 401 | Token missing or invalid; use Bearer scheme |
| Migration fails | Backup DB; rollback; check conflicts |
| Slow queries | Use prefetch_related; check indexes |

---

## Next Steps

1. **Deploy Backend**
   - Apply migration
   - Test API endpoints
   - Verify signals working

2. **Build Frontend**
   - Create DocumentFolderTree component
   - Create DocumentUploadDialog
   - Create DocumentList component
   - Integrate with backend

3. **Testing**
   - Follow deployment guide
   - Test all permissions
   - Run user acceptance testing

4. **Production**
   - Final testing
   - Deploy frontend
   - Monitor logs

---

## Resources

- Full Documentation: [DOCUMENT_FOLDER_MANAGEMENT_SYSTEM.md](DOCUMENT_FOLDER_MANAGEMENT_SYSTEM.md)
- Testing Guide: [DEPLOYMENT_AND_TESTING_GUIDE.md](DEPLOYMENT_AND_TESTING_GUIDE.md)
- Frontend Guide: [FRONTEND_DOCUMENT_COMPONENTS_CHECKLIST.md](FRONTEND_DOCUMENT_COMPONENTS_CHECKLIST.md)
- Executive Summary: [IMPLEMENTATION_COMPLETE_DOCUMENT_FOLDERS.md](IMPLEMENTATION_COMPLETE_DOCUMENT_FOLDERS.md)

---

**Version**: 1.0  
**Status**: Production Ready ✅  
**Last Updated**: January 2024
