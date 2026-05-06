# Document Permissions Implementation Guide

## Overview

This document describes the implementation of **role-based permission matrix for document operations** in the Documents module. Admins can now configure what operations (View, Upload/Create, Edit, Delete, Download) each role can perform on documents globally, ensuring secure and consistent access control.

---

## Architecture

### Permission Types

| Operation | Description | Default |
|-----------|-------------|---------|
| **View** | Read documents, list contents | All roles |
| **Upload/Create** | Upload new files to folders | Admin, Engineering, PM, Vendors |
| **Edit** | Modify existing documents | Admin, Engineering, PM, Vendors |
| **Delete** | Remove documents | Admin, Engineering, PM only |
| **Download** | Export/save documents locally | All roles |

### Default Permission Matrix

| Role | View | Upload | Edit | Delete | Download |
|------|------|--------|------|--------|----------|
| **Admin** | ✓ | ✓ | ✓ | ✓ | ✓ |
| **Engineering** | ✓ | ✓ | ✓ | ✓ | ✓ |
| **Project Manager** | ✓ | ✓ | ✓ | ✓ | ✓ |
| **Vendors** | ✓ | ✓ | ✓ | ✗ | ✓ |
| **ISP** | ✓ | ✓ | ✓ | ✗ | ✓ |
| **Network** | ✓ | ✓ | ✓ | ✗ | ✓ |
| **Operations** | ✓ | ✗ | ✗ | ✗ | ✗ |
| **Finance** | ✓ | ✗ | ✗ | ✗ | ✗ |
| **Reports** | ✓ | ✗ | ✗ | ✗ | ✗ |

---

## Backend Implementation

### 1. Database Model

**File**: `backend/api/models.py`

```python
class DocumentPermission(models.Model):
    """
    Defines what operations (View, Upload/Create, Edit, Delete, Download) 
    each role can perform.
    """
    ROLE_CHOICES = [
        ('admin', 'Admin'),
        ('operations', 'Operations'),
        ('finance', 'Finance'),
        ('project_manager', 'Project Manager'),
        ('engineering', 'Engineering'),
        ('vendors', 'Vendors'),
        ('isp', 'ISP Management'),
        ('network', 'Network Operations'),
        ('reports', 'Reports'),
    ]
    
    OPERATION_CHOICES = [
        ('view', 'View Documents'),
        ('upload', 'Upload/Create Documents'),
        ('edit', 'Edit Documents'),
        ('delete', 'Delete Documents'),
        ('download', 'Download Documents'),
    ]
    
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)
    operation = models.CharField(max_length=20, choices=OPERATION_CHOICES)
    enabled = models.BooleanField(default=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ('role', 'operation')
```

### 2. API Endpoints

**Endpoint**: `GET/PATCH /api/documents/permissions/`

#### GET - Retrieve current permissions matrix

**Request:**
```http
GET /api/documents/permissions/
Authorization: Bearer {token}
```

**Response:**
```json
{
  "admin": {
    "view": true,
    "upload": true,
    "edit": true,
    "delete": true,
    "download": true
  },
  "engineering": {
    "view": true,
    "upload": true,
    "edit": true,
    "delete": true,
    "download": true
  },
  "finance": {
    "view": true,
    "upload": false,
    "edit": false,
    "delete": false,
    "download": false
  }
  // ... other roles
}
```

#### PATCH - Update permissions

**Request:**
```http
PATCH /api/documents/permissions/
Authorization: Bearer {token}
Content-Type: application/json

{
  "finance": {
    "upload": true,
    "edit": false,
    "download": true
  }
}
```

**Response:**
```json
{
  "message": "Document permissions updated successfully",
  "saved": {
    "finance": {
      "upload": true,
      "edit": false,
      "download": true
    }
  },
  "errors": null
}
```

### 3. Serializer

**File**: `backend/api/serializers.py`

```python
class DocumentPermissionSerializer(serializers.ModelSerializer):
    role_display = serializers.CharField(source='get_role_display', read_only=True)
    operation_display = serializers.CharField(source='get_operation_display', read_only=True)
    
    class Meta:
        model = DocumentPermission
        fields = ['id', 'role', 'role_display', 'operation', 'operation_display', 'enabled', 'created_at', 'updated_at']
        read_only_fields = ['created_at', 'updated_at']
```

### 4. URL Configuration

**File**: `backend/api/urls.py`

```python
path('documents/permissions/', views.document_permissions, name='document-permissions'),
```

---

## Frontend Implementation

### 1. Permission Management UI Component

**File**: `src/pages/DocumentPermissions.tsx`

**Features:**
- Permission matrix table with roles (rows) and operations (columns)
- Checkbox controls for enabling/disabling permissions
- Real-time UI updates on permission changes
- Save/Cancel buttons to persist changes
- Admin-only access restriction
- Permission change highlighting
- Legend showing operation descriptions
- Default behavior documentation

**Key Functions:**
```typescript
// Load current permissions from API
async function loadPermissions()

// Update a specific permission in UI
function handlePermissionChange(role: string, operation: string, enabled: boolean)

// Save all permission changes to backend
async function handleSavePermissions()

// Discard unsaved changes
function handleResetChanges()
```

**Usage:**
1. Admin navigates to Settings → Document Permissions
2. Reviews current permission matrix
3. Enables/disables operations for specific roles
4. Clicks "Save Permissions" button
5. Changes are persisted to database
6. Toast notification confirms update

### 2. Menu Integration

**File**: `src/lib/rbac.ts`

Document Permissions added to Settings menu (admin-only):
```typescript
const MENU_SETTINGS_ADMIN: MenuItem = {
  title: 'Settings', url: '',
  subItems: [
    { title: 'Users', url: '/users', subItems: [] },
    { title: 'Roles', url: '/roles', subItems: [] },
    { title: 'Document Permissions', url: '/document-permissions', subItems: [] },
  ],
};
```

**File**: `src/components/AppSidebar.tsx`

Icon mapping:
```typescript
"Document Permissions": Shield,
```

### 3. Permission Enforcement in Documents Page

**File**: `src/pages/Documents.tsx`

To enforce document permissions, add permission checks before document operations:

```typescript
// Example: Check if user can upload
function canUploadDocument(userType: string, docPermissions: DocumentPermissions): boolean {
  return docPermissions[userType]?.['upload'] ?? false;
}

// Example: Check if user can delete
function canDeleteDocument(userType: string, docPermissions: DocumentPermissions): boolean {
  return docPermissions[userType]?.['delete'] ?? false;
}

// In component:
const [documentPermissions, setDocumentPermissions] = useState<DocumentPermissions>({});

useEffect(() => {
  loadDocumentPermissions();
}, []);

async function loadDocumentPermissions() {
  const response = await fetch('/api/documents/permissions/', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (response.ok) {
    setDocumentPermissions(await response.json());
  }
}

// Hide upload button if user doesn't have permission
{canUploadDocument(userType, documentPermissions) && (
  <Button onClick={() => setUploadOpen(true)}>
    + Upload Document
  </Button>
)}

// Hide delete button if user doesn't have permission
{canDeleteDocument(userType, documentPermissions) && (
  <button onClick={() => deleteDocument(doc.id)}>
    Delete
  </button>
)}
```

### 4. Route Protection

**File**: `src/App.tsx`

Added protected route for Document Permissions (admin-only):
```typescript
<Route 
  path="document-permissions" 
  element={<ProtectedRoute><DocumentPermissions /></ProtectedRoute>} 
/>
```

The `ProtectedRoute` component enforces that only authenticated users can access this route.

---

## Setup & Configuration

### 1. Run Django Migrations

```bash
cd backend
python manage.py migrate
```

This creates the `api_documentpermission` table.

### 2. Seed Default Permissions (Optional)

```bash
cd backend
python seed_document_permissions.py
```

Output:
```
============================================================
SEEDING DEFAULT DOCUMENT PERMISSIONS
============================================================

📋 Role: admin
  ✓ Created: view         ✓
  ✓ Created: upload       ✓
  ✓ Created: edit         ✓
  ✓ Created: delete       ✓
  ✓ Created: download     ✓

📋 Role: engineering
  ✓ Created: view         ✓
  ✓ Created: upload       ✓
...

============================================================
✅ DEFAULT DOCUMENT PERMISSIONS SEEDED SUCCESSFULLY
============================================================

Total DocumentPermission records: 45
Expected: 9 roles × 5 operations = 45 records
```

### 3. Admin Configuration (UI)

1. Navigate to **Settings → Document Permissions**
2. Review the permission matrix
3. Enable/disable operations per role
4. Click **Save Permissions**
5. Permissions are immediately enforced across the application

---

## Usage Examples

### Example 1: Restrict Finance from Uploading Documents

1. Go to Settings → Document Permissions
2. Find the **Finance** row
3. Uncheck the **Upload/Create** checkbox
4. Click Save Permissions
5. Finance users can now only view documents

### Example 2: Allow Vendors to Delete Documents

1. Go to Settings → Document Permissions
2. Find the **Vendors** row
3. Check the **Delete** checkbox
4. Click Save Permissions
5. Vendors can now delete documents they uploaded

### Example 3: Disable Download for Operations Role

1. Go to Settings → Document Permissions
2. Find the **Operations** row
3. Uncheck the **Download** checkbox
4. Click Save Permissions
5. Operations users can view but cannot download documents

---

## Permission Enforcement Logic

### Backend Enforcement (Recommended)

When users attempt document operations, the backend should validate permissions:

```python
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_document(request):
    user = request.user
    user_type = user.user_type
    
    # Check if user's role has upload permission
    doc_perm = DocumentPermission.objects.filter(
        role=user_type,
        operation='upload',
        enabled=True
    ).first()
    
    if not doc_perm:
        return Response(
            {'error': 'You do not have permission to upload documents'},
            status=status.HTTP_403_FORBIDDEN
        )
    
    # Process upload...
    return Response({'success': True})
```

### Frontend UI Masking (UX Enhancement)

Hide inaccessible actions from the UI to prevent user confusion:

```typescript
// Only show upload button if user has permission
{canUpload && <Button>Upload</Button>}

// Only show delete button if user has permission
{canDelete && <IconButton><Trash2 /></IconButton>}

// Only show download link if user has permission
{canDownload && <a href="#">Download</a>}
```

---

## Testing Checklist

- [ ] Admin can access Document Permissions page
- [ ] Non-admin users cannot access Document Permissions page
- [ ] Permission matrix displays correctly with all 9 roles and 5 operations
- [ ] Checkboxes can be checked/unchecked (admin only)
- [ ] Changes are marked as "modified" (yellow indicator)
- [ ] Save button is disabled when no changes
- [ ] Save button is enabled after making changes
- [ ] Cancel button reverts changes to last saved state
- [ ] Toast notifications show on save/error
- [ ] Permissions are persisted to database
- [ ] Default permissions match the matrix table
- [ ] Switching between pages doesn't lose unsaved changes
- [ ] No permission checks fail (404s, 403s are handled gracefully)
- [ ] Document operations respect the configured permissions

---

## Database Schema

### DocumentPermission Table

```sql
CREATE TABLE api_documentpermission (
  id INTEGER PRIMARY KEY AUTO_INCREMENT,
  role VARCHAR(20) NOT NULL,
  operation VARCHAR(20) NOT NULL,
  enabled BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_role_operation (role, operation)
);
```

### Example Queries

```sql
-- Get all permissions for a role
SELECT * FROM api_documentpermission WHERE role = 'finance';

-- Check if a role can perform an operation
SELECT * FROM api_documentpermission 
WHERE role = 'vendors' AND operation = 'delete' AND enabled = TRUE;

-- Count enabled/disabled permissions by role
SELECT role, 
       SUM(IF(enabled, 1, 0)) as enabled_count,
       SUM(IF(NOT enabled, 1, 0)) as disabled_count
FROM api_documentpermission
GROUP BY role;
```

---

## UI Preview

```
┌─ Document Permissions ────────────────────────────────────────────┐
│ Configure document operation permissions for each role.           │
│                                                                    │
│ ┌─ Permission Matrix ───────────────────────────────────────────┐ │
│ │                                                                │ │
│ │ Role              │ View │ Upload │ Edit │ Delete │ Download │ │
│ │ ─────────────────┼──────┼────────┼──────┼────────┼──────────  │ │
│ │ Admin (Admin)    │ [✓]  │  [✓]   │ [✓]  │  [✓]   │   [✓]   │ │
│ │ Engineering      │ [✓]  │  [✓]   │ [✓]  │  [✓]   │   [✓]   │ │
│ │ Project Manager  │ [✓]  │  [✓]   │ [✓]  │  [✓]   │   [✓]   │ │
│ │ Vendors          │ [✓]  │  [✓]   │ [✓]  │  [ ]   │   [✓]   │ │
│ │ ISP Management   │ [✓]  │  [✓]   │ [✓]  │  [ ]   │   [✓]   │ │
│ │ Finance          │ [✓]  │  [ ]   │ [ ]  │  [ ]   │   [ ]   │ │
│ │ Operations       │ [✓]  │  [ ]   │ [ ]  │  [ ]   │   [ ]   │ │
│ │ Reports          │ [✓]  │  [ ]   │ [ ]  │  [ ]   │   [ ]   │ │
│ │                                                                │ │
│ └────────────────────────────────────────────────────────────────┘ │
│                                                                    │
│                        [Cancel] [Save Permissions]                 │
└────────────────────────────────────────────────────────────────────┘
```

---

## Troubleshooting

### Issue: Document Permissions page returns 404

**Solution:**
- Ensure migrations have been run: `python manage.py migrate`
- Check that the route is added in `src/App.tsx`
- Verify the API endpoint in `backend/api/urls.py`

### Issue: Permissions not saving

**Solution:**
- Check browser console for errors
- Verify user is admin (only admins can save)
- Check network tab to see API response status
- Ensure database has write permissions

### Issue: Users still can access operations despite permission disabled

**Solution:**
- Ensure the Documents page is checking `DocumentPermission` before showing action buttons
- Add backend validation to refuse operations without permission
- Clear browser cache (localStorage might have cached permissions)

---

## Future Enhancements

- [ ] Per-folder permission overrides (granular control)
- [ ] Permission audit log (track who changed what when)
- [ ] Bulk permission import/export (CSV)
- [ ] Permission templates/presets (Quick configs)
- [ ] Time-based permissions (temporary access)
- [ ] Document-level permissions (specific files)
- [ ] Group-based permissions (teams/departments)

---

## Related Files

- Backend: `backend/api/models.py` - DocumentPermission model
- Backend: `backend/api/views.py` - document_permissions endpoint
- Backend: `backend/api/urls.py` - URL routing
- Backend: `backend/api/serializers.py` - DocumentPermissionSerializer
- Frontend: `src/pages/DocumentPermissions.tsx` - UI component
- Frontend: `src/lib/rbac.ts` - Menu configuration
- Frontend: `src/App.tsx` - Route configuration
- Database: `backend/seed_document_permissions.py` - Seed script
