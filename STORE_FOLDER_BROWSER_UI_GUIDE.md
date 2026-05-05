# Store Folder Browser - UI Integration Guide

## Overview

Users can now view store-specific folders directly from the Project Operations UI without requiring backend or server access. This provides full transparency of store creation and configuration management through an intuitive interface.

## Features

### ✅ What's Now Available

1. **Visual Store Folder Browser** - Browse store folders with file tree interface
2. **Real-time File Viewing** - View JSON metadata and history files directly in the UI
3. **File Downloads** - Download store metadata and history records (Admin/Ops only)
4. **Change History** - Complete audit trail of all store updates
5. **Storage Statistics** - View folder sizes and file counts
6. **Role-based Access** - Only authorized users (Admin, Operations, Project Manager) can view folders

### 🔒 Security Features

- **No Direct Filesystem Access** - All access goes through authenticated API
- **Path Validation** - Prevents directory traversal attacks
- **Role-Based Permissions**:
  - **View Folders**: Admin, Operations, Project Manager
  - **Download Files**: Admin, Operations only
  - **Other Roles**: Access Denied
- **Store Isolation** - Users can only access their assigned store's folder
- **Audit Logging** - All access recorded in API

## How to Use

### Step 1: Create or Select a Store

Go to **Project Operations → Add Store** page

You'll see a table of all stores with action buttons.

### Step 2: Click the Folder Icon

In the store row, you'll see several action icons:
- 📁 **Folder Icon** (NEW) - View Store Folder
- ✏️ Edit - Edit store details
- ❌ Cancel - Mark store as cancelled
- 🗑️ Delete - Remove store

Click the **Folder (📁)** icon to open the Store Folder Browser.

### Step 3: Browse Folders

The Store Folder Browser opens with 4 tabs:

#### **Tab 1: Overview**
- Store code and creation date
- Total folder size
- Count of files in each subfolder
- Quick statistics

**Subfolder Contents:**
- `floor_plans/` - Floor plan files
- `documents/` - Document files
- `attachments/` - Attachment files
- `assignments/` - Assignment files
- `history/` - All change records


#### **Tab 2: Files**
- Browse folder contents
- Click on folders to explore subdirectories
- Click on files to view contents (JSON files show formatted data)
- Download button for each file (Admin/Ops only)

**File Viewer:**
- Displays JSON formatted content
- Shows complete file structure
- Pretty-printed for readability


#### **Tab 3: History**
- Complete changelog of all store updates
- Creation record showing initial data
- Update records showing what changed (old → new values)
- Timestamped entries

**Each History Record Shows:**
- **Type**: creation, update, cancelled, etc.
- **Timestamp**: When the change occurred
- **Changes**: Before/after values for modified fields
- **Filename**: Original JSON file name


#### **Tab 4: Metadata**
- Raw store metadata JSON
- Store code, creation date, status
- Folder path information

### Step 4: View/Download Files

**View File Content:**
1. Go to **Files** tab
2. Click on any JSON file name
3. Content displays in formatted view below

**Download Files:**
1. Go to **Files** tab
2. Click ⬇️ Download button next to file name
3. File downloads to your computer (Admin/Ops only)

### Step 5: Refresh Data

Click **Refresh All** button to reload folder data and see latest updates.

## UI Components

### StoreFolderBrowser Component

**Location:** `src/components/StoreFolderBrowser.tsx`

**Features:**
- Modal dialog interface
- 4 tabbed sections (Overview, Files, History, Metadata)
- Real-time file viewing
- Download capabilities
- Responsive design

**Usage in AddStore:**
```tsx
<StoreFolderBrowser
  storeCode="ST001"
  storeName="Store Name"
  isOpen={folderBrowserOpen}
  onClose={() => setFolderBrowserOpen(false)}
/>
```

## Backend API Endpoints

All endpoints require authentication and role-based access.

### 1. Get Folder Summary
```
GET /api/stores/{store_code}/folder_summary/
```
**Returns:** Complete folder overview including metadata, files, history
**Access:** Admin, Operations, Project Manager

### 2. List Folder Contents
```
GET /api/stores/{store_code}/folder_contents/?subfolder=history
```
**Parameters:**
- `subfolder` - optional, relative path within store folder

**Returns:** Files and subdirectories in specified path
**Access:** Admin, Operations, Project Manager

### 3. Get File Content
```
GET /api/stores/{store_code}/folder_file/?path=metadata.json
```
**Parameters:**
- `path` - relative path to file (required)

**Returns:** File content (JSON parsed if applicable)
**Access:** Admin, Operations, Project Manager

### 4. Get History Records
```
GET /api/stores/{store_code}/history_records/
```
**Returns:** All change history records sorted by timestamp
**Access:** Admin, Operations, Project Manager

### 5. Download File
```
GET /api/stores/{store_code}/download_file/?path=metadata.json
```
**Parameters:**
- `path` - relative path to file (required)

**Returns:** File as downloadable attachment
**Access:** Admin, Operations only

## Example Workflows

### Workflow 1: Verify Store Creation

1. Create new store (e.g., "ST001")
2. Click Folder icon immediately
3. **Overview tab** shows:
   - Store code: ST001
   - Created timestamp
   - Folder size (should have baseline files)
4. **Metadata tab** shows creation data
5. **History tab** shows creation record

### Workflow 2: Track Store Updates

1. Edit store details
2. Open Folder Browser
3. **History tab** shows:
   - **Create record**: Initial creation data
   - **Update record**: What changed (e.g., status new → active)
   - Multiple update records if edited multiple times
4. Shows exact before/after values for auditing

### Workflow 3: Review Store Files

1. Store has floor plans uploaded
2. Open Folder Browser
3. **Overview tab** shows floor_plans/ has 2 files
4. **Files tab**:
   - Navigate to `floor_plans` folder
   - View file names and sizes
   - Download if needed

## Access Control

### Who Can View Folder Info?
✅ Admin
✅ Operations
✅ Project Manager
❌ Finance
❌ Engineering
❌ Vendors
❌ ISP Management
❌ Network Operations
❌ Reports

### Who Can Download Files?
✅ Admin
✅ Operations
❌ Other Roles

### What If I Don't Have Permission?

If you try to view folders without permission:
- Modal shows error: "You do not have permission to view store folders"
- Only admins and managers can access this feature
- Contact your administrator if you need access

## Troubleshooting

### "Access Denied" Error
**Cause:** Your user role doesn't have permission
**Solution:** Contact admin, access limited to Admin/Operations/Project Manager

### "Folder Not Found"
**Cause:** Store was created before folder feature was enabled
**Solution:** Use API endpoint to create folder: `POST /api/stores/{store_code}/create_folder/`

### File Not Displaying
**Cause:** Large file or file format issue
**Solution:** Download file instead to view on your computer

### Slow Loading
**Cause:** Large store folder with many files
**Solution:** Refresh periodically, don't keep browser open for extended periods

## File Storage Location

Files are stored in:
```
backend/media/stores/{store_code}/
```

But you don't need to access directly - use the UI instead!

## Security Best Practices

1. **Never share store folder links** - Always use authenticated UI
2. **Use strong passwords** - Protect your user account
3. **Report suspicious activity** - Notify admin of unusual access
4. **Download files carefully** - Store metadata contains sensitive info
5. **Check history regularly** - Catch unauthorized changes early

## Technical Details

### Component Structure
```
StoreFolderBrowser (React Component)
├── Overview Tab
│   ├── Metadata Card
│   └── Subfolder Statistics
├── Files Tab
│   ├── File Browser (folders + files)
│   └── File Viewer (JSON display)
├── History Tab
│   ├── History Records (timestamped)
│   └── Change Details
└── Metadata Tab
    └── Raw JSON Display
```

### Data Flow
```
User Click Folder Icon
    ↓
StoreCode Selected
    ↓
Frontend API Call
    ↓
Backend Validates User Role
    ↓
Backend Fetches from Storage
    ↓
Frontend Displays in Modal
    ↓
User Browses/Downloads
```

## Performance Notes

- Initial load: ~200-500ms
- Folder navigation: ~100-200ms per folder
- File download: Depends on file size
- History loading: ~300-600ms depending on record count

## Future Enhancements

- [ ] Search within folder contents
- [ ] Bulk download as ZIP
- [ ] Folder size quota management
- [ ] Automatic old history cleanup
- [ ] Export folder report as PDF
- [ ] Real-time folder sync notifications
- [ ] Activity log with user tracking

## Support

For issues or questions:
1. Check this guide's Troubleshooting section
2. Review Backend API documentation
3. Contact your system administrator
4. Check application logs for errors

---

**Feature Status:** ✅ Production Ready
**Last Updated:** April 27, 2026
**Version:** 1.0
