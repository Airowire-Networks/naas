# Store Folder Management - Quick Reference

## What's New

When you create a store in Project Operations, a folder structure is automatically created in the database to organize all store-related files and track all changes.

## How It Works

### 1. Creating a Store
```
Frontend → Create Store Form → POST /api/stores/ → Backend Creates:
- Store record in database
- Folder: stores/{store_code}/
- Metadata file: stores/{store_code}/metadata.json
- Subdirectories for floor plans, documents, attachments, assignments
- History record: stores/{store_code}/history/create_TIMESTAMP.json
```

### 2. Updating a Store
```
Frontend → Edit Store → PUT /api/stores/{store_code}/ → Backend:
- Updates store record
- Tracks what changed (old value → new value)
- Saves update record: stores/{store_code}/history/update_TIMESTAMP.json
```

### 3. Accessing Folder Info
```
GET /api/stores/folder_info/?store_code=ST001
Returns:
{
  "store_code": "ST001",
  "created_at": "2026-04-27T10:30:00",
  "folder_path": "stores/ST001",
  "status": "active",
  "size_bytes": 102400
}
```

## Folder Structure

```
backend/media/
└── stores/
    └── ST001/                  (store code)
        ├── metadata.json       (store info & creation time)
        ├── floor_plans/        (floor plan files)
        ├── documents/          (document files)
        ├── attachments/        (attachment files)
        ├── assignments/        (assignment files)
        └── history/            (all changes tracked here)
            ├── create_20260427_103000.json
            ├── update_20260427_110530.json
            ├── update_20260427_114215.json
            └── ...
```

## Sample Data

### metadata.json
```json
{
  "store_code": "ST001",
  "created_at": "2026-04-27T10:30:00",
  "folder_path": "stores/ST001",
  "status": "active"
}
```

### history/create_TIMESTAMP.json
```json
{
  "type": "create",
  "timestamp": "2026-04-27T10:30:00",
  "changes": {
    "store_code": "ST001",
    "store": "Premium Store",
    "city": "New York",
    "status": "new"
  }
}
```

### history/update_TIMESTAMP.json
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

## Key Files

| File | Purpose |
|------|---------|
| `backend/api/store_folder_utils.py` | Core folder management functions |
| `backend/api/models.py` | Store model with store_folder_path field |
| `backend/api/views.py` | Enhanced StoreViewSet with auto folder creation |
| `backend/api/migrations/0015_add_store_folder_path.py` | Database migration |

## Frontend Impact

**No changes needed to frontend!** All folder management happens automatically on the backend:
- When user creates store → folder created automatically
- When user updates store → changes saved to history automatically
- Standard API endpoints work as before

## Running the Migration

```bash
cd backend
python manage.py migrate
```

## Testing

### Create a new store and verify folder
1. Create store via API: `POST /api/stores/`
2. Check: `backend/media/stores/{store_code}/metadata.json` should exist
3. Check: `backend/media/stores/{store_code}/history/create_*.json` should exist

### Update store and verify history
1. Update store via API: `PUT /api/stores/{store_code}/`
2. Check: `backend/media/stores/{store_code}/history/update_*.json` should have the changes

### Get folder info
```bash
curl http://localhost:8000/api/stores/folder_info/?store_code=ST001 \
  -H "Authorization: Bearer {token}"
```

## Benefits

✅ **Organized**: All store files in one place
✅ **Tracked**: Complete audit trail of all changes
✅ **Automatic**: No manual folder management needed
✅ **Scalable**: Works with local and cloud storage
✅ **Compliant**: Ready for audits and compliance

## Architecture

```
Store → API Request → StoreViewSet
                      ├── create() → create_store_folder()
                      │              ├── Create directory structure
                      │              ├── Initialize metadata.json
                      │              └── Save creation record
                      │
                      └── update() → Changes detected
                                    └── save_store_update()
                                       └── Save update_TIMESTAMP.json
```

## Utility Functions

### `create_store_folder(store_code)`
Creates folder structure for a new store
- Creates subdirectories: floor_plans, documents, attachments, assignments, history
- Creates metadata.json with store info
- Returns folder path on success

### `save_store_update(store_code, update_data, change_type)`
Saves changes to history folder
- Tracks old_value → new_value for each changed field
- Creates timestamped JSON file in history folder
- Called automatically on store update

### `get_store_folder_info(store_code)`
Retrieves folder metadata
- Returns store_code, created_at, folder_path, status, size_bytes
- Called by folder_info API endpoint

### `list_store_folders()`
Lists all existing store folders
- Returns list of store codes with folders
- Called by folder_info endpoint without store_code parameter

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Folder not created | Run migration, check media dir permissions |
| Updates not tracked | Ensure you use API (not direct DB) |
| Permission errors | Check Django media directory permissions |
| Storage errors | For Supabase, verify credentials in env |

## Next Phase

Once stable, can add:
- Automatic compression of old history files
- Bulk store folder management
- Store folder backup/restore
- Folder size quotas per store
- Export store folder as ZIP
