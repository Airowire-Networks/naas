#!/usr/bin/env python
"""
Clean up duplicate "Internal" folders from the database.
Run with: python cleanup_internal.py
"""
import os
import sys
import django

# Setup Django
sys.path.insert(0, os.path.dirname(__file__))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from api.models import DocumentFolder

# Delete all old "Internal" folders
deleted_count, _ = DocumentFolder.objects.filter(
    folder_name='Internal',
    folder_type='internal',
    parent_folder=None
).delete()

print(f"✓ Deleted {deleted_count} old 'Internal' folders from database")
print("✓ Documents page will now show only the Internal category")
print("✓ Store folders will appear with their proper names when you click Internal")
