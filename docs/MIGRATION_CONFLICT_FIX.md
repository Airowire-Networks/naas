# Migration Conflict Resolution

## Issue
There are two migration files with the same number (0014):
- `0014_document_folder_structure.py` (old - should be removed)
- `0014_add_store_poc_location_fields.py` (existing)

This causes Django to fail during initialization.

## Solution
Delete the file: `backend/api/migrations/0014_document_folder_structure.py`

The correct migration is now: `backend/api/migrations/0017_document_folder_structure.py`

This new migration:
- Depends on: 0016_add_config_status_fields
- Creates: DocumentFolder and FolderPermission tables
- Updates: Document model with folder and document_type fields

## Steps to Fix
1. Delete: `backend/api/migrations/0014_document_folder_structure.py`
2. Restart Django server
3. Verify migrations: `python manage.py showmigrations api`

The 0017_document_folder_structure should show as not yet applied, then apply automatically on startup.
