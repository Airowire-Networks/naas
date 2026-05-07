#!/usr/bin/env python
"""Diagnostic script to verify backend can start"""
import os
import sys

# Add backend to path
sys.path.insert(0, os.path.dirname(__file__))

# Test 1: Can Python parse the files?
print("=" * 50)
print("STEP 1: Checking Python Syntax")
print("=" * 50)

import py_compile
files_to_check = [
    'api/models.py',
    'api/serializers.py', 
    'api/views.py',
    'api/urls.py',
    'api/apps.py',
    'api/signals.py',
]

for file in files_to_check:
    try:
        py_compile.compile(file, doraise=True)
        print(f"✓ {file}")
    except py_compile.PyCompileError as e:
        print(f"✗ {file}")
        print(f"  Error: {e}")
        sys.exit(1)

# Test 2: Setup Django
print("\n" + "=" * 50)
print("STEP 2: Django Setup")
print("=" * 50)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')

try:
    import django
    django.setup()
    print("✓ Django setup successful")
except Exception as e:
    print(f"✗ Django setup failed: {e}")
    print(f"  Exception: {type(e).__name__}")
    sys.exit(1)

# Test 3: Import models
print("\n" + "=" * 50)
print("STEP 3: Importing Models")
print("=" * 50)

try:
    from api.models import (
        DocumentFolder, FolderPermission, Document, 
        Store, Vendor, CustomUser
    )
    print("✓ All models imported successfully")
except ImportError as e:
    print(f"✗ Model import failed: {e}")
    sys.exit(1)

# Test 4: Import serializers
print("\n" + "=" * 50)
print("STEP 4: Importing Serializers")
print("=" * 50)

try:
    from api.serializers import (
        DocumentFolderSerializer, FolderPermissionSerializer,
        DocumentSerializer
    )
    print("✓ All serializers imported successfully")
except ImportError as e:
    print(f"✗ Serializer import failed: {e}")
    sys.exit(1)

# Test 5: Import views
print("\n" + "=" * 50)
print("STEP 5: Importing Views")
print("=" * 50)

try:
    from api.views import (
        DocumentFolderViewSet, FolderPermissionViewSet,
        DocumentViewSet, check_folder_permission
    )
    print("✓ All views imported successfully")
except ImportError as e:
    print(f"✗ View import failed: {e}")
    sys.exit(1)
except Exception as e:
    print(f"✗ View import error: {e}")
    print(f"  Exception: {type(e).__name__}")
    sys.exit(1)

# Test 6: Check signals
print("\n" + "=" * 50)
print("STEP 6: Checking Signals")
print("=" * 50)

try:
    from api import signals
    print("✓ Signals module loaded successfully")
except ImportError as e:
    print(f"✗ Signal import failed: {e}")
    sys.exit(1)

# Test 7: URL configuration
print("\n" + "=" * 50)
print("STEP 7: Checking URL Configuration")
print("=" * 50)

try:
    from backend.urls import urlpatterns
    print("✓ URL configuration loaded successfully")
except Exception as e:
    print(f"✗ URL config failed: {e}")
    sys.exit(1)

print("\n" + "=" * 50)
print("✅ ALL CHECKS PASSED - Backend should start!")
print("=" * 50)
print("\nRun: py manage.py runserver")
