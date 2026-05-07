# Store Folder Management System

## Overview
When a new store is created in Project Operations, a corresponding folder structure is automatically created in the database/media storage. All updates, changes, and related files for that store are organized and saved within the store's folder.

## Folder Structure

For each store, the following folder structure is created:

```
stores/
  └── {store_code}/
      ├── metadata.json           # Store metadata and creation timestamp
      ├── floor_plans/            # Floor plan files
      ├── documents/              # Store documents
      ├── attachments/            # Task attachments and files
      ├── assignments/            # assignment files
      └── history/                # Change history and updates
          ├── create_YYYYMMDD_HHMMSS.json     # Creation record
          ├── update_YYYYMMDD_HHMMSS.json     # Update records (timestamped)
          └── ...
```

## Features

### 1. Automatic Folder Creation
When a store is created via `POST /api/stores/`:
- A folder is created with structure above
- `metadata.json` is initialized with store code and creation timestamp
- Store record is updated with `store_folder_path`
- Creation record is saved to history

### 2. Change Tracking
When a store is updated via `PUT/PATCH /api/stores/{store_code}/`:
- All changes are tracked (old_value → new_value)
- A timestamped update record is saved to `history/` folder
- Each update creates a new JSON file: `update_YYYYMMDD_HHMMSS.json`

### 3. Folder Information
Access folder information via: `GET /api/stores/folder_info/?store_code={store_code}`

Response:
```json
{
  "status": "success",
  "data": {
    "store_code": "ST001",
    "created_at": "2026-04-27T10:30:00",
    "folder_path": "stores/ST001",
    "status": "active",
    "size_bytes": 102400
  }
}
```

### 4. Manual Folder Creation
If a store's folder needs to be created manually (for existing stores):
`POST /api/stores/{store_code}/create_folder/`

## API Endpoints

### Store Creation
```bash
POST /api/stores/
Content-Type: application/json

{
  "store_code": "ST001",
  "store": "Store Name",
  "city": "City Name",
  "status": "new",
  ...
}

Response (201):
{
  "id": 1,
  "store_code": "ST001",
  "store": "Store Name",
  "store_folder_path": "stores/ST001",
  "message": "Store created successfully with folder: stores/ST001",
  ...
}
```

### Store Update
```bash
PUT /api/stores/ST001/
Content-Type: application/json

{
  "status": "active",
  "priority": "high",
  ...
}

# Automatically saves changes to stores/ST001/history/update_YYYYMMDD_HHMMSS.json
```

### Get Folder Info
```bash
GET /api/stores/folder_info/?store_code=ST001
```

### List All Store Folders
```bash
GET /api/stores/folder_info/
```

## Backend Implementation

### New Files Created

1. **`api/store_folder_utils.py`** - Core utility functions:
   - `get_store_folder_path(store_code)` - Get folder path
   - `create_store_folder(store_code)` - Create folder structure
   - `save_store_update(store_code, update_data, change_type)` - Save updates to history
   - `get_store_folder_size(store_code)` - Calculate folder size
   - `get_store_folder_info(store_code)` - Get folder metadata
   - `list_store_folders()` - List all store folders

2. **`api/migrations/0015_add_store_folder_path.py`** - Database migration:
   - Adds `store_folder_path` field to Store model

### Modified Files

1. **`api/models.py`**:
   - Added `store_folder_path` field to Store model

2. **`api/views.py`**:
   - Imported store folder utilities
   - Added `create()` override to StoreViewSet
   - Added `update()` override to StoreViewSet
   - Added `folder_info()` action to get folder information
   - Added `create_folder()` action to manually create folders

## Usage Flow

### Creating a New Store

1. **Frontend**: User submits store creation form
2. **API**: POST request to `/api/stores/`
3. **Backend**:
   - Store record created in database
   - `create_store_folder()` called automatically
   - Folder structure created in media storage
   - `metadata.json` initialized
   - Creation record saved: `history/create_YYYYMMDD_HHMMSS.json`
   - `store_folder_path` updated in Store record
4. **Frontend**: Success response with folder path

### Updating a Store

1. **Frontend**: User modifies store details
2. **API**: PUT/PATCH request to `/api/stores/{store_code}/`
3. **Backend**:
   - Changes detected (old_value vs new_value)
   - Store record updated
   - Update record saved: `history/update_YYYYMMDD_HHMMSS.json`
4. **Frontend**: Success response with change tracking info

## File Storage Details

The actual files are stored in Django's media directory:
```
backend/media/
  └── stores/
      └── {store_code}/
          └── [subdirectories and files]
```

For production with Supabase Storage, this would store in:
```
stores/{store_code}/[files]
```

## Examples

### Store Creation History
File: `stores/ST001/history/create_20260427_103000.json`
```json
{
  "type": "create",
  "timestamp": "2026-04-27T10:30:00",
  "changes": {
    "store_code": "ST001",
    "store": "Premium Store",
    "city": "New York",
    "status": "new",
    "priority": "high"
  }
}
```

### Store Update History
File: `stores/ST001/history/update_20260427_110530.json`
```json
{
  "type": "update",
  "timestamp": "2026-04-27T11:05:30",
  "changes": {
    "status": {
      "old_value": "new",
      "new_value": "active"
    },
    "priority": {
      "old_value": "high",
      "new_value": "medium"
    }
  }
}
```

### Store Metadata
File: `stores/ST001/metadata.json`
```json
{
  "store_code": "ST001",
  "created_at": "2026-04-27T10:30:00",
  "folder_path": "stores/ST001",
  "status": "active"
}
```

## Migration Instructions

1. **Backup database** (recommended)
2. **Run migration**:
   ```bash
   cd backend
   python manage.py migrate
   ```
3. **Create folders for existing stores** (optional):
   ```bash
   # For each existing store, POST to /api/stores/{store_code}/create_folder/
   curl -X POST http://localhost:8000/api/stores/ST001/create_folder/ \
     -H "Authorization: Bearer {token}"
   ```

## Benefits

✅ **Organized Storage**: Each store has dedicated folder
✅ **Change Tracking**: Complete audit trail of all updates
✅ **Easy Access**: All store-related files in one place
✅ **Scalability**: Works with both local and cloud storage
✅ **Audit Ready**: Timestamped records for compliance
✅ **Future-Proof**: Ready for attachments, documents, and reports

## Troubleshooting

### Folder not created
- Check Django media permissions
- Verify storage backend is configured
- Check server logs for errors

### Permission denied errors
- Ensure media directory has write permissions
- Check Supabase storage credentials (if using cloud)

### Missing history records
- Check that store updates use the API (not direct database)
- Verify `save_store_update()` is called

## Future Enhancements

- [ ] Auto-archive old update records
- [ ] Folder backup and restore
- [ ] Export store folder as ZIP
- [ ] Store folder size quota management
- [ ] Automatic cleanup of orphaned folders
