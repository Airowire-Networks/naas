"""
Store Folder Management Utilities

Handles creation and management of store folders in the database/media structure.
Each store gets a dedicated folder containing:
- Store metadata and change history
- Floor plans and attachments
- Documents and assignments
"""

import os
import json
from datetime import datetime
from pathlib import Path
from django.conf import settings
from django.core.files.storage import default_storage
from django.core.files.base import ContentFile


def get_store_folder_path(store_code):
    """
    Get the base folder path for a store
    Format: stores/{store_code}
    """
    return f"stores/{store_code}"


def create_store_folder(store_code):
    """
    Create folder structure for a new store
    Creates: stores/{store_code}/ with subdirectories
    
    Returns: folder_path if successful, None if failed
    """
    try:
        base_folder = get_store_folder_path(store_code)
        
        # Create subdirectories by saving a .gitkeep file in each
        subfolders = [
            '',  # Base folder
            'floor_plans',
            'documents',
            'attachments',
            'assignments',
            'history'
        ]
        
        for subfolder in subfolders:
            if subfolder:
                path = f"{base_folder}/{subfolder}/.gitkeep"
            else:
                path = f"{base_folder}/.gitkeep"
            
            # Save gitkeep to ensure folder exists
            default_storage.save(path, ContentFile(b''))
        
        # Create metadata file
        metadata = {
            'store_code': store_code,
            'created_at': datetime.now().isoformat(),
            'folder_path': base_folder,
            'status': 'active'
        }
        
        metadata_path = f"{base_folder}/metadata.json"
        default_storage.save(metadata_path, ContentFile(json.dumps(metadata, indent=2)))
        
        print(f"✅ Store folder created: {base_folder}")
        return base_folder
        
    except Exception as e:
        print(f"❌ Error creating store folder for {store_code}: {str(e)}")
        return None


def save_store_update(store_code, update_data, change_type='update'):
    """
    Save store updates/changes to the history folder
    Creates timestamped changelog entries
    
    Args:
        store_code: The store code
        update_data: Dictionary of changed fields
        change_type: 'create', 'update', 'cancel', etc.
    
    Returns: True if successful, False otherwise
    """
    try:
        base_folder = get_store_folder_path(store_code)
        history_folder = f"{base_folder}/history"
        
        # Create timestamped changelog
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        filename = f"{history_folder}/{change_type}_{timestamp}.json"
        
        change_record = {
            'type': change_type,
            'timestamp': datetime.now().isoformat(),
            'changes': update_data
        }
        
        default_storage.save(filename, ContentFile(json.dumps(change_record, indent=2)))
        
        print(f"✅ Store update saved: {filename}")
        return True
        
    except Exception as e:
        print(f"❌ Error saving store update for {store_code}: {str(e)}")
        return False


def get_store_folder_size(store_code):
    """
    Calculate total size of all files in store folder
    
    Returns: Size in bytes
    """
    try:
        base_folder = get_store_folder_path(store_code)
        total_size = 0
        
        # List all files in the store folder
        directories, files = default_storage.listdir(base_folder)
        
        for filename in files:
            file_path = f"{base_folder}/{filename}"
            total_size += default_storage.size(file_path)
        
        # Recursively check subdirectories
        for directory in directories:
            dir_path = f"{base_folder}/{directory}"
            sub_dirs, sub_files = default_storage.listdir(dir_path)
            for sub_filename in sub_files:
                file_path = f"{dir_path}/{sub_filename}"
                total_size += default_storage.size(file_path)
        
        return total_size
        
    except Exception as e:
        print(f"⚠️  Could not calculate folder size for {store_code}: {str(e)}")
        return 0


def get_store_folder_info(store_code):
    """
    Get information about a store's folder
    
    Returns: Dictionary with folder metadata, or None if folder doesn't exist
    """
    try:
        base_folder = get_store_folder_path(store_code)
        metadata_path = f"{base_folder}/metadata.json"
        
        if default_storage.exists(metadata_path):
            metadata_content = default_storage.open(metadata_path).read()
            metadata = json.loads(metadata_content)
            metadata['size_bytes'] = get_store_folder_size(store_code)
            return metadata
        
        return None
        
    except Exception as e:
        print(f"⚠️  Error reading folder info for {store_code}: {str(e)}")
        return None


def list_store_folders():
    """
    List all existing store folders
    
    Returns: List of store codes with folders
    """
    try:
        stores_folder = 'stores'
        if not default_storage.exists(stores_folder):
            return []
        
        directories, _ = default_storage.listdir(stores_folder)
        return directories
        
    except Exception as e:
        print(f"⚠️  Error listing store folders: {str(e)}")
        return []


def validate_store_code(store_code):
    """
    Validate store code to prevent directory traversal attacks
    
    Returns: True if valid, False otherwise
    """
    # Only allow alphanumeric and underscores/dashes
    if not store_code or not all(c.isalnum() or c in ['_', '-'] for c in store_code):
        return False
    # Max length check
    if len(store_code) > 50:
        return False
    return True


def list_folder_contents(store_code, subfolder=''):
    """
    List contents of a store folder or subfolder
    
    Returns: {
        'path': 'stores/ST001/floor_plans',
        'files': [...],
        'subdirs': [...],
        'total_size': bytes
    }
    """
    try:
        # Validate store code
        if not validate_store_code(store_code):
            return {'error': 'Invalid store code'}
        
        # Prevent directory traversal
        if '..' in subfolder or subfolder.startswith('/'):
            return {'error': 'Invalid path'}
        
        base_folder = get_store_folder_path(store_code)
        target_path = f"{base_folder}/{subfolder}".rstrip('/')
        
        # Verify path exists and belongs to store
        if not default_storage.exists(target_path):
            return {'error': 'Path not found', 'path': target_path}
        
        subdirs, files = default_storage.listdir(target_path)
        
        # Filter out .gitkeep files
        files = [f for f in files if f != '.gitkeep']
        
        file_list = []
        total_size = 0
        
        for filename in files:
            file_path = f"{target_path}/{filename}"
            try:
                size = default_storage.size(file_path)
                total_size += size
                
                # Get file modification time if available
                modified = None
                try:
                    modified = default_storage.get_modified_time(file_path)
                    modified = modified.isoformat()
                except:
                    pass
                
                file_list.append({
                    'name': filename,
                    'size': size,
                    'path': f"{subfolder}/{filename}".lstrip('/'),
                    'modified': modified,
                    'type': 'file'
                })
            except Exception as e:
                print(f"⚠️  Error getting file info for {filename}: {str(e)}")
        
        subdir_list = []
        for dirname in subdirs:
            subdir_list.append({
                'name': dirname,
                'path': f"{subfolder}/{dirname}".lstrip('/'),
                'type': 'directory'
            })
        
        return {
            'store_code': store_code,
            'path': target_path,
            'relative_path': subfolder or '',
            'files': file_list,
            'subdirs': subdir_list,
            'total_size': total_size
        }
        
    except Exception as e:
        print(f"❌ Error listing folder contents for {store_code}: {str(e)}")
        return {'error': str(e)}


def get_file_content(store_code, file_path):
    """
    Safely read file content from within a store folder
    
    Args:
        store_code: The store code
        file_path: Relative path within the store folder (e.g., 'metadata.json' or 'history/update_123.json')
    
    Returns: File content as string/dict, or error message
    """
    try:
        # Validate store code
        if not validate_store_code(store_code):
            return None, 'Invalid store code'
        
        # Prevent directory traversal
        if '..' in file_path or file_path.startswith('/'):
            return None, 'Invalid path'
        
        base_folder = get_store_folder_path(store_code)
        full_path = f"{base_folder}/{file_path}".rstrip('/')
        
        # Verify path is within store folder
        if not full_path.startswith(base_folder):
            return None, 'Access denied'
        
        # Check if file exists
        if not default_storage.exists(full_path):
            return None, 'File not found'
        
        # Read file content
        with default_storage.open(full_path, 'r') as f:
            content = f.read()
        
        # Try to parse as JSON
        try:
            return json.loads(content), None
        except:
            return content, None
            
    except Exception as e:
        print(f"❌ Error reading file {file_path} for {store_code}: {str(e)}")
        return None, str(e)


def get_folder_tree(store_code, max_depth=3, current_depth=0):
    """
    Get complete folder structure as a tree for visualization
    
    Returns: Nested structure of folders and files
    """
    try:
        if current_depth > max_depth:
            return None  # Limit depth to prevent performance issues
        
        # Validate store code
        if not validate_store_code(store_code):
            return None
        
        base_folder = get_store_folder_path(store_code)
        
        def build_tree(path):
            try:
                subdirs, files = default_storage.listdir(path)
                
                # Filter out .gitkeep
                files = [f for f in files if f != '.gitkeep']
                
                node = {
                    'name': path.split('/')[-1] or store_code,
                    'type': 'directory',
                    'children': []
                }
                
                # Add files
                for filename in files:
                    file_path = f"{path}/{filename}"
                    try:
                        size = default_storage.size(file_path)
                        node['children'].append({
                            'name': filename,
                            'type': 'file',
                            'size': size,
                            'path': file_path
                        })
                    except:
                        pass
                
                # Add subdirectories (recursively)
                if current_depth < max_depth:
                    for dirname in subdirs:
                        dir_path = f"{path}/{dirname}"
                        subtree = build_tree(dir_path)
                        if subtree:
                            node['children'].append(subtree)
                
                return node
            except Exception as e:
                print(f"⚠️  Error building tree for {path}: {str(e)}")
                return None
        
        tree = build_tree(base_folder)
        return tree
        
    except Exception as e:
        print(f"❌ Error getting folder tree for {store_code}: {str(e)}")
        return None


def get_history_records(store_code):
    """
    Get all change history records for a store
    
    Returns: List of history records, sorted by timestamp (newest first)
    """
    try:
        # Validate store code
        if not validate_store_code(store_code):
            return []
        
        history_path = f"{get_store_folder_path(store_code)}/history"
        
        if not default_storage.exists(history_path):
            return []
        
        _, files = default_storage.listdir(history_path)
        files = sorted(files, reverse=True)  # Newest first
        
        records = []
        
        for filename in files:
            if filename.endswith('.json'):
                file_path = f"{history_path}/{filename}"
                try:
                    with default_storage.open(file_path, 'r') as f:
                        record = json.load(f)
                    record['filename'] = filename
                    records.append(record)
                except Exception as e:
                    print(f"⚠️  Error reading history file {filename}: {str(e)}")
        
        return records
        
    except Exception as e:
        print(f"❌ Error getting history for {store_code}: {str(e)}")
        return []


def get_store_folder_summary(store_code):
    """
    Get a complete summary of store folder including metadata and statistics
    
    Returns: Complete folder summary for UI display
    """
    try:
        # Validate store code
        if not validate_store_code(store_code):
            return None
        
        base_folder = get_store_folder_path(store_code)
        
        # Get metadata
        metadata_path = f"{base_folder}/metadata.json"
        metadata = None
        if default_storage.exists(metadata_path):
            metadata, _ = get_file_content(store_code, 'metadata.json')
        
        # Get folder info
        info = get_store_folder_info(store_code)
        
        # Get history summary
        history = get_history_records(store_code)
        
        # Get folder contents
        contents = list_folder_contents(store_code)
        
        # Count files by subfolder
        subfolder_stats = {}
        for subfolder in ['floor_plans', 'documents', 'attachments', 'assignments', 'history']:
            subfolder_contents = list_folder_contents(store_code, subfolder)
            if 'error' not in subfolder_contents:
                subfolder_stats[subfolder] = {
                    'file_count': len(subfolder_contents.get('files', [])),
                    'total_size': subfolder_contents.get('total_size', 0)
                }
        
        return {
            'store_code': store_code,
            'metadata': metadata,
            'folder_info': info,
            'history_count': len(history),
            'recent_history': history[:5],  # Last 5 records
            'subfolder_stats': subfolder_stats,
            'root_contents': contents
        }
        
    except Exception as e:
        print(f"❌ Error getting folder summary for {store_code}: {str(e)}")
        return None
