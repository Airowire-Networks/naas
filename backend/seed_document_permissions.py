"""
Migration to create default DocumentPermission entries.
This ensures all roles have document operation permissions configured.

Default permission matrix:
- Admin: All operations enabled
- Engineering, Project Manager: All operations enabled
- Vendors, ISP, Network: All except delete enabled
- Finance, Operations, Reports: Only view enabled
"""

import os
import sys
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
django.setup()

from api.models import DocumentPermission

# Define default permissions matrix
DEFAULT_PERMISSIONS_MATRIX = {
    'admin': {
        'view': True,
        'upload': True,
        'edit': True,
        'delete': True,
        'download': True,
    },
    'engineering': {
        'view': True,
        'upload': True,
        'edit': True,
        'delete': True,
        'download': True,
    },
    'project_manager': {
        'view': True,
        'upload': True,
        'edit': True,
        'delete': True,
        'download': True,
    },
    'operations': {
        'view': True,
        'upload': False,
        'edit': False,
        'delete': False,
        'download': False,
    },
    'finance': {
        'view': True,
        'upload': False,
        'edit': False,
        'delete': False,
        'download': False,
    },
    'vendors': {
        'view': True,
        'upload': True,
        'edit': True,
        'delete': False,
        'download': True,
    },
    'isp': {
        'view': True,
        'upload': True,
        'edit': True,
        'delete': False,
        'download': True,
    },
    'network': {
        'view': True,
        'upload': True,
        'edit': True,
        'delete': False,
        'download': True,
    },
    'reports': {
        'view': True,
        'upload': False,
        'edit': False,
        'delete': False,
        'download': False,
    },
}

print("=" * 60)
print("SEEDING DEFAULT DOCUMENT PERMISSIONS")
print("=" * 60)

for role, operations in DEFAULT_PERMISSIONS_MATRIX.items():
    print(f"\n📋 Role: {role}")
    for operation, enabled in operations.items():
        perm, created = DocumentPermission.objects.update_or_create(
            role=role,
            operation=operation,
            defaults={'enabled': enabled}
        )
        status = "✓ Created" if created else "✓ Updated"
        enabled_text = "✓" if enabled else "✗"
        print(f"  {status}: {operation:12} {enabled_text}")

print("\n" + "=" * 60)
print("✅ DEFAULT DOCUMENT PERMISSIONS SEEDED SUCCESSFULLY")
print("=" * 60)

# Show summary
total = DocumentPermission.objects.count()
print(f"\nTotal DocumentPermission records: {total}")
print(f"Expected: 9 roles × 5 operations = 45 records")
