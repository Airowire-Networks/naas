# Document Folder Management System - Implementation Guide

## Overview

A comprehensive document management system with **role-based folder permissions** at the store level. Automatically creates folder hierarchies when stores are created, supports dynamic vendor folders, and enforces permission-based document access.

---

## 1. Folder Hierarchy Structure

```
stores/{STORE_CODE}/
├── Internal/                          # Created automatically on store creation
│   └── documents...                   # Engineering, PMO: edit; Admin: admin
│
└── Vendors/ (parent folder)            # Created automatically on store creation
    ├── ISP/                            # Created when ISP vendor is added
    │   └── documents...                # ISP vendors: edit; Admin: admin
    │
    ├── Passive/                        # Created when Passive vendor is added
    │   └── documents...                # Passive vendors: edit; Admin: admin
    │
    └── {VendorType}/                   # Dynamically created per vendor
        └── documents...                # Vendor-specific: edit; Admin: admin
```

---

## 2. Role-Based Permissions

### Permission Matrix

| Role | Internal | Vendors (Parent) | Vendor Subfolder | Permission Level |
|------|----------|------------------|------------------|------------------|
| admin | ✓ | ✓ | ✓ | admin |
| engineering | ✓ | - | - | edit |
| project_manager | ✓ | - | - | edit |
| vendors | - | - | ✓ (own only) | edit |
| isp | - | - | ✓ (ISP folder) | edit |
| network | - | - | ✓ (Passive folder) | edit |
| finance | - | - | - | - |
| operations | - | - | - | - |
| reports | - | - | - | - |

### Permission Levels Explained

- **view**: Read documents, list folder contents, view metadata
- **edit**: Create/update/delete documents in folder, upload files
- **admin**: Manage folder permissions, delete folder (if empty), full control

---

## 3. Database Models

### DocumentFolder Model

```python
class DocumentFolder(models.Model):
    # Core Fields
    store_code (CharField)              # Link to store
    folder_name (CharField)             # Display name: "Internal", "ISP", etc.
    folder_type (CharField)             # Type: internal, vendor, isp, passive, other
    folder_path (CharField, unique with store_code)  # Full path: "stores/STORE-001/Internal"
    parent_folder (ForeignKey, self)    # Self-referential for hierarchy
    vendor_type (CharField, nullable)   # For vendor folders: identifies 'ISP', 'Passive'
    created_at (DateTimeField)          # Timestamp

Constraints:
    - unique_together: (store_code, folder_path)
    - Ensures no duplicate folder paths per store
```

### Document Model (Enhanced)

```python
class Document(models.Model):
    # Existing Fields (unchanged)
    file_name (CharField)
    file_url (CharField)
    store_code (CharField)
    uploaded_by (ForeignKey to CustomUser)
    file_size (BigIntegerField)
    is_shared (BooleanField)
    shared_with (JSONField)
    created_at (DateTimeField)
    updated_at (DateTimeField)
    
    # New Fields
    folder (ForeignKey to DocumentFolder, nullable)  # Document's folder
    document_type (CharField)           # Type: general, internal, isp, passive
```

### FolderPermission Model

```python
class FolderPermission(models.Model):
    folder (ForeignKey to DocumentFolder)  # Target folder
    user_type (CharField)               # Role: admin, engineering, vendors, etc.
    permission (CharField)              # Level: view, edit, admin

Constraints:
    - unique_together: (folder, user_type, permission)
    - One permission per (folder, role) combination
```

---

## 4. API Endpoints

### Document Folders Endpoints

#### List Folders
```
GET /api/document-folders/?store_code=STORE-001&folder_type=internal&parent_id=5
```
Query Parameters:
- `store_code` (required): Filter by store
- `folder_type` (optional): Filter by type (internal, vendor, isp, passive)
- `parent_id` (optional): Get subfolders of parent

Response:
```json
[
  {
    "id": 123,
    "store_code": "STORE-001",
    "folder_name": "Internal",
    "folder_type": "internal",
    "folder_path": "stores/STORE-001/Internal",
    "parent_folder": null,
    "vendor_type": null,
    "created_at": "2024-01-15T10:30:00Z",
    "permissions": [
      {
        "id": 456,
        "user_type": "engineering",
        "permission": "edit"
      }
    ],
    "documents": [
      {
        "id": 789,
        "file_name": "protocol.pdf"
      }
    ]
  }
]
```

#### Create Folder
```
POST /api/document-folders/
Content-Type: application/json

{
  "store_code": "STORE-001",
  "folder_name": "Q1 Reports",
  "folder_type": "other",
  "parent_folder": 123
}
```

Response: `201 Created` with created folder object

#### Get Folder Details
```
GET /api/document-folders/123/
```

Response: Folder with nested permissions and documents

#### Delete Folder (Empty Only)
```
DELETE /api/document-folders/123/
```

Returns `204 No Content` if successful, `400 Bad Request` if folder contains items

---

### Folder Permissions Endpoints

#### List Permissions for a Folder
```
GET /api/folder-permissions/?folder_id=123
```

#### Add Permission
```
POST /api/folder-permissions/
Content-Type: application/json

{
  "folder": 123,
  "user_type": "engineering",
  "permission": "edit"
}
```

#### Check User Permission
```
GET /api/folder-permissions/check_permission/?folder_id=123&permission=edit
```

Response:
```json
{
  "folder_id": 123,
  "user": "john.doe",
  "permission": "edit",
  "has_permission": true
}
```

#### Update Permission
```
PATCH /api/folder-permissions/456/
Content-Type: application/json

{
  "permission": "admin"
}
```

#### Remove Permission
```
DELETE /api/folder-permissions/456/
```

---

### Document Upload Endpoints

#### Upload to Specific Folder
```
POST /api/documents/
Content-Type: multipart/form-data

file: <binary file data>
store_code: STORE-001
folder_id: 123        # Optional - upload to this folder
document_type: internal
```

Response: `201 Created`
```json
{
  "id": 789,
  "file_name": "report.pdf",
  "file_url": "/media/documents/STORE-001/report.pdf",
  "store_code": "STORE-001",
  "folder": 123,
  "document_type": "internal",
  "uploaded_by": "john.doe",
  "file_size": 1024000,
  "created_at": "2024-01-15T10:35:00Z"
}
```

#### List Documents in Folder
```
GET /api/documents/?store_code=STORE-001&folder_id=123
```

#### Upload without Folder (Default)
```
POST /api/documents/
Content-Type: multipart/form-data

file: <binary file data>
store_code: STORE-001
```

---

## 5. Automatic Folder Structure Creation

### On Store Creation

**Trigger**: New Store object is created via `POST /api/stores/`

**Automatic Actions**:
1. Signal handler `create_store_document_folders()` is called
2. Creates `Internal` folder at `stores/{STORE_CODE}/Internal`
3. Sets permissions:
   - `engineering`: edit
   - `project_manager`: edit
   - `admin`: admin
4. Creates `Vendors` parent folder at `stores/{STORE_CODE}/Vendors`
5. Sets permission:
   - `admin`: admin

**Example**:
```
User creates store: POST /api/stores/
{
  "store_code": "STORE-NEW",
  "store_name": "Austin Branch",
  "location": "Austin, TX"
}

Response: 201 Created
✓ Internal folder auto-created
✓ Vendors folder auto-created
✓ All permissions auto-set
```

### On Vendor Creation

**Trigger**: New Vendor object is created via `POST /api/vendors/`

**Automatic Actions**:
1. Signal handler `create_vendor_document_folder()` is called
2. Gets or locates the `Vendors` parent folder
3. Creates vendor-specific subfolder: `stores/{STORE_CODE}/Vendors/{VENDOR_TYPE}`
4. Sets permissions based on vendor type:
   - `vendors`: edit (for general vendor type)
   - `admin`: admin
   - `isp`: edit (if vendor_type is 'ISP')
   - `network`: edit (if vendor_type is 'Passive')

**Example**:
```
User creates vendor: POST /api/vendors/
{
  "store_code": "STORE-001",
  "vendor_name": "Comcast",
  "vendor_type": "ISP"
}

Response: 201 Created
✓ ISP folder created at stores/STORE-001/Vendors/ISP
✓ Permissions auto-set: isp (edit), admin (admin)
```

---

## 6. Permission Checking System

### `check_folder_permission()` Utility Function

Used internally by ViewSets to validate access.

```python
has_permission = check_folder_permission(user, folder, permission_level)
# permission_level: 'view', 'edit', or 'admin'
```

**Logic**:
1. If user is superuser/staff → return True
2. Get user's role from profile (user_type)
3. Query FolderPermission table
4. Check permission hierarchy:
   - `view`: includes view, edit, admin
   - `edit`: includes edit, admin
   - `admin`: only admin

**Response**:
- `True`: User has permission
- `False`: User lacks permission or not in permission table

**Error Handling**:
- Returns `403 Forbidden` if user lacks permission
- Returns `404 Not Found` if folder doesn't exist
- Returns `400 Bad Request` if operation invalid

---

## 7. Usage Examples

### Example 1: Engineering User Uploads Document to Internal Folder

```
1. User (engineering@company.com) logs in
   - Token stored as localStorage.getItem('token')

2. User navigates to Documents → Internal folder

3. User clicks "Upload Document"
   - POST /api/documents/
   - Headers: Authorization: Bearer <token>
   - Body:
     {
       "file": <report.pdf>,
       "store_code": "STORE-001",
       "folder_id": 12,
       "document_type": "internal"
     }

4. Backend permission check:
   - get_user_role() → "engineering"
   - check_folder_permission(user, folder=12, "edit")
   - FolderPermission.objects.get(
       folder_id=12, user_type="engineering"
     ) → permission="edit" ✓
   
5. Document created and saved:
   - Document.objects.create(
       file_name="report.pdf",
       file_url="/media/documents/STORE-001/report.pdf",
       store_code="STORE-001",
       folder_id=12,
       document_type="internal",
       uploaded_by=user
     )

6. Response: 201 Created with document details
```

### Example 2: Vendor User Uploads Document to Own Folder

```
1. User (vendor@company.com, user_type='vendors') logs in

2. User navigates to Documents → Vendors → ISP

3. User clicks "Upload Document"
   - POST /api/documents/
   - Headers: Authorization: Bearer <token>
   - Body:
     {
       "file": <invoice.pdf>,
       "store_code": "STORE-001",
       "folder_id": 25
     }

4. Backend permission check:
   - get_user_role() → "vendors"
   - check_folder_permission(user, folder=25, "edit")
   - FolderPermission.objects.filter(
       folder_id=25, user_type="vendors"
     ) → permission="edit" ✓
   
5. Document created with vendor access only

6. Management user tries to access:
   - GET /api/documents/?folder_id=25
   - check_folder_permission() → False (no "view" for management)
   - Response: 403 Forbidden or filtered results
```

### Example 3: Admin Manages Permissions

```
1. Admin (admin@company.com, is_staff=True) logs in

2. Admin navigates to Settings → Folder Permissions

3. Admin grants "project_manager" role edit access to "Q1 Reports" folder:
   - POST /api/folder-permissions/
   - Headers: Authorization: Bearer <token>
   - Body:
     {
       "folder": 45,
       "user_type": "project_manager",
       "permission": "edit"
     }

4. Validation: User is_staff=True → permission granted ✓

5. FolderPermission created:
   - FolderPermission(folder_id=45, user_type="project_manager", permission="edit")

6. From now on, all project_manager users can:
   - view folder contents
   - upload/edit documents
   - Access is transparently granted
```

---

## 8. Frontend Integration

### Document Component (React)

```tsx
import { DocumentFolderTree } from '@/components/Documents/DocumentFolderTree'
import { DocumentUploadDialog } from '@/components/Documents/DocumentUploadDialog'
import { DocumentList } from '@/components/Documents/DocumentList'

export function DocumentsPage() {
  const [selectedFolder, setSelectedFolder] = useState(null)
  const storeCode = useParams().storeCode
  
  return (
    <div className="grid grid-cols-3 gap-4">
      {/* Folder Tree - Left Sidebar */}
      <DocumentFolderTree
        storeCode={storeCode}
        onFolderSelect={setSelectedFolder}
      />
      
      {/* Main Content - Documents List */}
      <div className="col-span-2">
        {selectedFolder && (
          <>
            <h2>{selectedFolder.folder_name}</h2>
            <DocumentUploadDialog
              folderId={selectedFolder.id}
              storeCode={storeCode}
            />
            <DocumentList
              folderId={selectedFolder.id}
              storeCode={storeCode}
            />
          </>
        )}
      </div>
    </div>
  )
}
```

### Folder Tree Component

Features:
- Hierarchical display (indented tree)
- Only shows folders user has permission to view
- Icons for folder types (📁 Internal, 🏢 Vendors, 📦 ISP, etc.)
- Expand/collapse subfolders
- Click to select and view contents

### Upload Dialog Component

- File picker
- Auto-detect store_code from URL
- Folder dropdown (filtered by user permissions)
- Document type selector
- Drag-and-drop support
- Progress bar
- Error messages

---

## 9. Migration & Deployment

### Running Migrations

```bash
# Apply migration to create tables
python manage.py migrate api

# Check migration status
python manage.py showmigrations api
```

### Migration File: 0014_document_folder_structure.py

Operations:
1. `CreateModel DocumentFolder` with 8 fields
2. `CreateModel FolderPermission` with 3 fields
3. `AddField folder` to Document (ForeignKey, nullable)
4. `AddField document_type` to Document (CharField)

### Post-Migration Setup

```bash
# Create initial folder structure for existing stores
python manage.py shell
```

```python
from api.models import Store
from api.views import create_store_folder_structure

for store in Store.objects.all():
    create_store_folder_structure(store.store_code)
    print(f"✓ Folders created for {store.store_code}")
```

---

## 10. API Testing & Troubleshooting

### Test Store Creation with Auto-Folder Creation

```bash
curl -X POST http://localhost:8000/api/stores/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "store_code": "TEST-001",
    "store_name": "Test Store",
    "location": "Test Location"
  }'
```

Expected Result:
- Store created
- Internal folder created
- Vendors folder created
- All permissions auto-set

### Test Document Upload with Permission Check

```bash
curl -X POST http://localhost:8000/api/documents/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@/path/to/document.pdf" \
  -F "store_code=TEST-001" \
  -F "folder_id=123"
```

Expected Result:
- If user has edit permission on folder: 201 Created
- If user lacks permission: 403 Forbidden
- If folder doesn't exist: 404 Not Found

### Verify Folder Permissions

```bash
curl -X GET 'http://localhost:8000/api/folder-permissions/check_permission/?folder_id=123&permission=edit' \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Response:
```json
{
  "folder_id": 123,
  "user": "john.doe",
  "permission": "edit",
  "has_permission": true
}
```

---

## 11. Known Limitations & Future Enhancements

### Current Limitations
- Document sharing across role boundaries not yet enforced
- Bulk operations (move multiple documents) not implemented
- No document versioning
- No retention/archival policies
- No document comments/annotations

### Planned Enhancements
- Document version history
- Cross-folder document sharing with audit trail
- Advanced search with folder filtering
- Document retention policies
- Folder-level workflow rules
- Document comments and collaboration

---

## 12. Support & Configuration

### Configuration Variables

In `settings.py`:
```python
# Document storage
MEDIA_ROOT = '/path/to/media'
MEDIA_URL = '/media/'

# Default storage
DEFAULT_FILE_STORAGE = 'django.core.files.storage.FileSystemStorage'
```

### Logging

Enable detailed logging for troubleshooting:
```python
LOGGING = {
    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
        },
    },
    'loggers': {
        'api.signals': {
            'handlers': ['console'],
            'level': 'DEBUG',
        },
        'api.views': {
            'handlers': ['console'],
            'level': 'DEBUG',
        },
    },
}
```

---

## Summary

This document folder management system provides:
✅ Automatic folder creation on store/vendor creation
✅ Hierarchical folder structure with self-referential FK
✅ Role-based permissions at folder level
✅ Permission enforcement in API layer
✅ Seamless integration with document upload workflow
✅ Scalable for unlimited folder nesting
✅ Audit trail via uploaded_by tracking

Ready for production deployment!
