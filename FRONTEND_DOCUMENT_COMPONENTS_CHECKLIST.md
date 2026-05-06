# Frontend Document Management System - Implementation Checklist

## Overview
React components and pages for the document folder management system with role-based folder hierarchy visualization and upload workflows.

---

## Components to Build

### 1. DocumentFolderTree Component
**Location**: `src/components/Documents/DocumentFolderTree.tsx`

**Props**:
```typescript
interface DocumentFolderTreeProps {
  storeCode: string
  onFolderSelect: (folder: DocumentFolder) => void
  expandedFolders?: number[]
  onExpandChange?: (folderId: number, expanded: boolean) => void
}
```

**Features**:
- [ ] Fetch folder hierarchy from API: `GET /api/document-folders/?store_code={storeCode}`
- [ ] Recursive tree rendering with indentation
- [ ] Icons for folder types (📁, 🏢, 📦, etc.)
- [ ] Click handler for folder selection
- [ ] Expand/collapse toggle for subfolders
- [ ] Loading states and error handling
- [ ] Permission-based folder filtering (hide inaccessible folders)
- [ ] Right-click context menu for folder actions (create subfolder, delete if empty)

**State Management**:
```typescript
const [folders, setFolders] = useState<DocumentFolder[]>([])
const [expandedFolders, setExpandedFolders] = useState<Set<number>>()
const [loading, setLoading] = useState(false)
const [error, setError] = useState<string | null>(null)
```

**API Calls**:
```typescript
// Load folders on mount
useEffect(() => {
  fetch(`/api/document-folders/?store_code=${storeCode}`, {
    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
  })
    .then(r => r.json())
    .then(setFolders)
    .catch(setError)
}, [storeCode])
```

---

### 2. DocumentUploadDialog Component
**Location**: `src/components/Documents/DocumentUploadDialog.tsx`

**Props**:
```typescript
interface DocumentUploadDialogProps {
  folderId: number
  storeCode: string
  onUploadSuccess?: (document: Document) => void
  open: boolean
  onOpenChange: (open: boolean) => void
}
```

**Features**:
- [ ] Modal dialog with form
- [ ] File input with drag-and-drop
- [ ] File type validation (pdf, doc, docx, xlsx, etc.)
- [ ] File size validation (max 100MB)
- [ ] Folder dropdown (auto-populated with accessible folders)
- [ ] Document type selector radio buttons:
  - [ ] General
  - [ ] Internal
  - [ ] ISP
  - [ ] Passive
- [ ] Upload progress bar
- [ ] Error messages with HTTP status handling:
  - [ ] 401: "Session expired, please login again"
  - [ ] 403: "You don't have permission to upload to this folder"
  - [ ] 400: "Invalid file type or size"
- [ ] Success message with document link
- [ ] Auto-close on successful upload or manual close

**State Management**:
```typescript
const [file, setFile] = useState<File | null>(null)
const [documentType, setDocumentType] = useState('general')
const [selectedFolderId, setSelectedFolderId] = useState(folderId)
const [uploading, setUploading] = useState(false)
const [uploadProgress, setUploadProgress] = useState(0)
const [error, setError] = useState<string | null>(null)
const [success, setSuccess] = useState(false)
```

**API Call**:
```typescript
const handleUpload = async () => {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('store_code', storeCode)
  formData.append('folder_id', selectedFolderId)
  formData.append('document_type', documentType)
  
  const xhr = new XMLHttpRequest()
  xhr.upload.addEventListener('progress', (e) => {
    setUploadProgress((e.loaded / e.total) * 100)
  })
  
  xhr.addEventListener('load', () => {
    if (xhr.status === 201) {
      setSuccess(true)
      onUploadSuccess?.(JSON.parse(xhr.responseText))
    }
  })
  
  xhr.addEventListener('error', () => {
    handleUploadError(xhr.status)
  })
  
  xhr.open('POST', '/api/documents/')
  xhr.setRequestHeader('Authorization', `Bearer ${localStorage.getItem('token')}`)
  xhr.send(formData)
}
```

---

### 3. DocumentList Component
**Location**: `src/components/Documents/DocumentList.tsx`

**Props**:
```typescript
interface DocumentListProps {
  folderId: number
  storeCode: string
  refreshTrigger?: number
}
```

**Features**:
- [ ] DataTable with columns:
  - [ ] File name (clickable to download)
  - [ ] File size (formatted: 1.2 MB)
  - [ ] Uploaded by (user name)
  - [ ] Created date (formatted: "Jan 15, 2024")
  - [ ] Actions menu:
    - [ ] Download
    - [ ] Share (if permitted)
    - [ ] Delete (if owner or admin)
    - [ ] Move (if permitted)
- [ ] Pagination (20 items per page)
- [ ] Sort by name, size, date, uploader
- [ ] Search/filter by file name or type
- [ ] Loading skeleton
- [ ] Empty state message
- [ ] Error handling
- [ ] Permissions-based action visibility:
  - [ ] Download: "view" permission minimum
  - [ ] Delete: "edit" permission minimum
  - [ ] Share: "edit" permission minimum

**State Management**:
```typescript
const [documents, setDocuments] = useState<Document[]>([])
const [loading, setLoading] = useState(false)
const [currentPage, setCurrentPage] = useState(1)
const [sortBy, setSortBy] = useState('created_at')
const [searchQuery, setSearchQuery] = useState('')
```

**API Calls**:
```typescript
// Load documents for folder
const loadDocuments = async () => {
  const params = new URLSearchParams({
    folder_id: folderId,
    page: currentPage,
    ordering: sortBy,
    search: searchQuery
  })
  
  fetch(`/api/documents/?${params}`, {
    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
  })
    .then(r => r.json())
    .then(data => setDocuments(data.results))
    .catch(handleError)
}

// Download document
const downloadDocument = (document: Document) => {
  const link = document.createElement('a')
  link.href = document.file_url
  link.download = document.file_name
  link.click()
}

// Delete document
const deleteDocument = async (documentId: number) => {
  fetch(`/api/documents/${documentId}/`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
  })
    .then(() => loadDocuments())
    .catch(handleError)
}
```

---

### 4. DocumentsPage Component
**Location**: `src/pages/Documents/DocumentsPage.tsx`

**Features**:
- [ ] Layout: 3-column grid
  - [ ] Left: DocumentFolderTree (1/4 width)
  - [ ] Right: DocumentUploadDialog + DocumentList (3/4 width)
- [ ] Store selector (if user has access to multiple stores)
- [ ] Breadcrumb navigation: Store > Folder1 > Folder2 > Current Folder
- [ ] Refresh button to reload document list
- [ ] Statistics bar:
  - [ ] Total folders: X
  - [ ] Total documents: Y
  - [ ] Storage used: X GB
- [ ] Permission badge on folder name (View/Edit/Admin)
- [ ] Role badge (showing user's role)

**Implementation Template**:
```typescript
export function DocumentsPage() {
  const { storeCode } = useParams()
  const [selectedFolder, setSelectedFolder] = useState<DocumentFolder | null>(null)
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  
  return (
    <div className="flex h-screen">
      {/* Left Sidebar - Folder Tree */}
      <div className="w-1/4 border-r overflow-y-auto">
        <DocumentFolderTree
          storeCode={storeCode}
          onFolderSelect={setSelectedFolder}
        />
      </div>
      
      {/* Right Content Area */}
      <div className="w-3/4 p-6 overflow-y-auto">
        {selectedFolder ? (
          <>
            {/* Breadcrumb & Actions */}
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-2xl font-bold">{selectedFolder.folder_name}</h2>
                <p className="text-gray-500">{selectedFolder.folder_path}</p>
              </div>
              <Button onClick={() => setUploadDialogOpen(true)}>
                + Upload Document
              </Button>
            </div>
            
            {/* Upload Dialog */}
            <DocumentUploadDialog
              folderId={selectedFolder.id}
              storeCode={storeCode}
              open={uploadDialogOpen}
              onOpenChange={setUploadDialogOpen}
              onUploadSuccess={() => setRefreshTrigger(t => t + 1)}
            />
            
            {/* Document List */}
            <DocumentList
              folderId={selectedFolder.id}
              storeCode={storeCode}
              refreshTrigger={refreshTrigger}
            />
          </>
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-400">Select a folder to view documents</p>
          </div>
        )}
      </div>
    </div>
  )
}
```

---

### 5. FolderPermissionDialog Component (Admin Only)
**Location**: `src/components/Documents/FolderPermissionDialog.tsx`

**Props**:
```typescript
interface FolderPermissionDialogProps {
  folderId: number
  open: boolean
  onOpenChange: (open: boolean) => void
  onPermissionUpdated?: () => void
}
```

**Features**:
- [ ] Modal displaying permission matrix:
  - [ ] Rows: User roles (admin, engineering, project_manager, vendors, isp, etc.)
  - [ ] Columns: Permission levels (view, edit, admin)
  - [ ] Checkboxes for current permissions (checked if user has permission)
- [ ] Add new permission:
  - [ ] Role dropdown
  - [ ] Permission dropdown
  - [ ] Add button
- [ ] Remove permission (X button on each row)
- [ ] Admin-only visibility check
- [ ] Success/error messages
- [ ] Reload permissions on update

**State Management**:
```typescript
const [permissions, setPermissions] = useState<FolderPermission[]>([])
const [selectedRole, setSelectedRole] = useState('')
const [selectedPermission, setSelectedPermission] = useState('view')
const [loading, setLoading] = useState(false)
```

---

## Integration Checklist

### Setup
- [ ] Add routing for Documents page: `/store/:storeCode/documents`
- [ ] Update navigation menu with Documents link
- [ ] Create documents layout wrapper
- [ ] Set up shared components directory structure

### API Integration
- [ ] Verify all API endpoints are accessible
- [ ] Test token-based authentication
- [ ] Test permission validation (401/403 responses)
- [ ] Handle CORS if needed

### State Management
- [ ] Consider using React Context for store-level data
- [ ] Use localStorage for UI state (expanded folders, sorting preferences)
- [ ] Implement error boundary for document components

### Error Handling
- [ ] Display toasts for upload success/failure
- [ ] Show permission error messages (403)
- [ ] Handle session expiration (401)
- [ ] Retry logic for failed API calls

### Performance Optimization
- [ ] Lazy load DocumentFolderTree subfolders
- [ ] Memoize component renders (useMemo, React.memo)
- [ ] Pagination for large document lists
- [ ] Debounce search input

### Accessibility
- [ ] Keyboard navigation for folder tree
- [ ] ARIA labels for buttons and dialogs
- [ ] Proper heading hierarchy
- [ ] Focus management in dialogs

### Testing
- [ ] Unit tests for components
- [ ] Integration tests for API calls
- [ ] Test role-based permission display
- [ ] E2E test for complete upload workflow

---

## UI Component Library Usage

Using Shadcn/ui components:

```typescript
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
```

---

## Backend API Endpoints Quick Reference

```
GET    /api/document-folders/          - List folders
POST   /api/document-folders/          - Create folder
GET    /api/document-folders/{id}/     - Get folder details
DELETE /api/document-folders/{id}/     - Delete empty folder

GET    /api/folder-permissions/        - List permissions
POST   /api/folder-permissions/        - Create permission
GET    /api/folder-permissions/check_permission/ - Check user permission
DELETE /api/folder-permissions/{id}/   - Remove permission

POST   /api/documents/                 - Upload document
GET    /api/documents/                 - List documents
DELETE /api/documents/{id}/            - Delete document
```

---

## Sample Styling (Tailwind CSS)

```css
/* Folder tree item */
.folder-tree-item {
  @apply pl-4 py-2 hover:bg-gray-100 cursor-pointer rounded;
}

.folder-tree-item.selected {
  @apply bg-blue-100 border-l-4 border-blue-500;
}

/* Upload dialog */
.upload-dropzone {
  @apply border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 hover:bg-blue-50 transition;
}

/* Document list */
.document-row {
  @apply hover:bg-gray-50 transition;
}

/* Permission badge */
.permission-badge {
  @apply px-2 py-1 rounded text-xs font-semibold;
}

.permission-badge.edit {
  @apply bg-blue-100 text-blue-800;
}

.permission-badge.admin {
  @apply bg-red-100 text-red-800;
}

.permission-badge.view {
  @apply bg-green-100 text-green-800;
}
```

---

## Testing Sample Data

```typescript
const mockDocumentFolder: DocumentFolder = {
  id: 1,
  store_code: 'STORE-001',
  folder_name: 'Internal',
  folder_type: 'internal',
  folder_path: 'stores/STORE-001/Internal',
  parent_folder: null,
  vendor_type: null,
  created_at: new Date().toISOString(),
  permissions: [
    { id: 1, user_type: 'engineering', permission: 'edit' },
    { id: 2, user_type: 'admin', permission: 'admin' }
  ],
  documents: []
}

const mockDocument: Document = {
  id: 1,
  file_name: 'Protocol.pdf',
  file_url: '/media/documents/STORE-001/Protocol.pdf',
  store_code: 'STORE-001',
  folder: 1,
  document_type: 'internal',
  uploaded_by: 'john.doe',
  file_size: 1024000,
  created_at: new Date().toISOString(),
  is_shared: false,
  shared_with: []
}
```

---

## Deployment Checklist

- [ ] Backend API endpoints tested and working
- [ ] Migration applied: `python manage.py migrate api`
- [ ] All frontend components created and styled
- [ ] API authentication verified (token handling)
- [ ] Permission system validated (403 responses working)
- [ ] Error handling tested for all edge cases
- [ ] Performance tested with large document lists
- [ ] Accessibility audit completed
- [ ] Unit and integration tests passing
- [ ] E2E tests passing
- [ ] Documentation reviewed
- [ ] Ready for user acceptance testing (UAT)

---

**Next Step**: Start with DocumentFolderTree component, then build upward to DocumentsPage for a modular, testable approach.
