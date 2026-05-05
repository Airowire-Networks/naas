#!/usr/bin/env python
"""Quick test to verify backend can start without import errors"""
import os
import sys
import django

# Add backend to path
sys.path.insert(0, os.path.dirname(__file__))

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

print("✓ Django setup successful")

# Test imports
try:
    from api.models import DocumentFolder, FolderPermission, Document
    print("✓ Models imported successfully")
except ImportError as e:
    print(f"✗ Model import failed: {e}")
    sys.exit(1)

try:
    from api.serializers import DocumentFolderSerializer, FolderPermissionSerializer
    print("✓ Serializers imported successfully")
except ImportError as e:
    print(f"✗ Serializer import failed: {e}")
    sys.exit(1)

try:
    from api.views import DocumentFolderViewSet, FolderPermissionViewSet
    print("✓ ViewSets imported successfully")
except ImportError as e:
    print(f"✗ ViewSet import failed: {e}")
    sys.exit(1)

try:
    from api.signals import create_store_document_folders
    print("✓ Signals imported successfully")
except ImportError as e:
    print(f"✗ Signal import failed: {e}")
    sys.exit(1)

print("\n✅ All imports successful - backend should start")
