#!/usr/bin/env python
"""Fix vendor permissions for all roles"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from api.models import RolePermission

# Updated permissions matching the backend DEFAULT_ROLE_PERMISSIONS
UPDATED_PERMISSIONS = {
    'admin': [
        '/dashboard', '/documents', '/profile', '/upload', '/stores', '/inventory',
        '/delivery', '/labelling', '/subscriptions', '/invoices', '/project-manager',
        '/project-manager/dashboard', '/project-manager/load-site', '/project-manager/device-configurations',
        '/engineering/my-heatmaps', '/engineering/device-configurations',
        '/vendors', '/vendors/overview', '/vendors/board', '/isp-management', '/network-operations', '/reports',
        '/additional-assets', '/stores/add',
        '/fortimanager', '/fortimanager/settings', '/fortimanager/monitoring',
        '/users', '/roles',
    ],
    'operations': ['/dashboard', '/documents', '/profile', '/upload', '/stores', '/stores/add', '/inventory', '/delivery', '/labelling'],
    'finance': ['/dashboard', '/documents', '/profile', '/upload', '/subscriptions', '/invoices'],
    'project_manager': ['/dashboard', '/documents', '/profile', '/upload', '/project-manager', '/project-manager/dashboard', '/project-manager/load-site', '/project-manager/device-configurations', '/engineering/my-heatmaps', '/engineering/device-configurations', '/additional-assets', '/stores/add'],
    'engineering': ['/dashboard', '/documents', '/profile', '/upload', '/engineering/my-heatmaps', '/engineering/device-configurations'],
    'vendors': ['/dashboard', '/documents', '/profile', '/upload', '/vendors', '/vendors/overview', '/vendors/board'],
    'isp': ['/dashboard', '/documents', '/profile', '/upload', '/isp-management'],
    'network': ['/dashboard', '/documents', '/profile', '/upload', '/network-operations'],
    'reports': ['/dashboard', '/documents', '/profile', '/upload', '/reports'],
}

print("Updating RolePermission table...\n")

for role, permissions in UPDATED_PERMISSIONS.items():
    role_perm, created = RolePermission.objects.update_or_create(
        role=role,
        defaults={'permissions': permissions}
    )
    status = "✓ Created" if created else "✓ Updated"
    print(f"{status}: {role} with {len(permissions)} permissions")
    
    # Show if vendor routes were added
    if '/vendors/overview' in permissions and '/vendors/board' in permissions:
        print(f"  → Includes /vendors/overview and /vendors/board")

print("\n✅ All role permissions updated successfully!")
print("   Users will see the new menu items on their next login.")
