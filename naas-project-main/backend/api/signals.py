"""
Signal handlers for automatic document folder structure creation.
Triggered when stores or vendor tasks are created to ensure consistent folder hierarchy.
"""

from django.db.models.signals import post_save
from django.dispatch import receiver

try:
    from .models import Store, VendorTask, DocumentFolder, FolderPermission
except ImportError:
    # Models not yet available during app initialization
    pass


@receiver(post_save, sender=Store)
def create_store_document_folders(sender, instance, created, **kwargs):
    """
    Create default document folder structure when a new store is created.
    Creates: Internal folder and Vendors parent folder with default permissions.
    Role permissions:
      - Internal: engineering=edit, project_manager=edit, admin=admin, finance/operations/reports=view
      - Vendors:  admin=admin, finance/operations/reports=view
    """
    if created:
        try:
            from .models import DocumentFolder, FolderPermission
            store_code = instance.store_code

            # ── Internal folder ────────────────────────────────────────────
            internal_folder, _ = DocumentFolder.objects.get_or_create(
                store_code=store_code,
                folder_name='Internal',
                folder_type='internal',
                defaults={
                    'folder_path': f'stores/{store_code}/Internal',
                    'parent_folder': None,
                    'vendor_type': None,
                }
            )

            for role, perm in [
                ('engineering', 'edit'),
                ('project_manager', 'edit'),
                ('admin', 'admin'),
                ('finance', 'view'),
                ('operations', 'view'),
                ('reports', 'view'),
                ('network', 'view'),
            ]:
                FolderPermission.objects.get_or_create(
                    folder=internal_folder,
                    user_type=role,
                    defaults={'permission': perm}
                )

            # ── Vendors parent folder ──────────────────────────────────────
            vendors_folder, _ = DocumentFolder.objects.get_or_create(
                store_code=store_code,
                folder_name='Vendors',
                folder_type='vendor',
                defaults={
                    'folder_path': f'stores/{store_code}/Vendors',
                    'parent_folder': None,
                    'vendor_type': None,
                }
            )

            for role, perm in [
                ('admin', 'admin'),
                ('finance', 'view'),
                ('operations', 'view'),
                ('reports', 'view'),
                ('network', 'view'),
                ('vendors', 'view'),
                ('isp', 'view'),
                ('engineering', 'view'),
                ('project_manager', 'view'),
            ]:
                FolderPermission.objects.get_or_create(
                    folder=vendors_folder,
                    user_type=role,
                    defaults={'permission': perm}
                )

            print(f"✓ Document folder structure created for store {store_code}")

        except Exception as e:
            print(f"✗ Error creating document folders for store {instance.store_code}: {str(e)}")


@receiver(post_save, sender=VendorTask)
def create_vendor_task_document_folder(sender, instance, created, **kwargs):
    """
    Create a vendor-type subfolder under the store's Vendors folder when a
    VendorTask is created.  Uses vendor.service_type as the folder name
    (e.g. 'ISP', 'Passive').
    Role permissions:
      - vendors: edit   (all vendor-type users can see vendor docs)
      - admin: admin
      - isp: edit       (when service_type == 'ISP')
      - network: edit   (when 'passive' in service_type)
      - finance/operations/reports: view
    """
    if not created:
        return
    try:
        from .models import DocumentFolder, FolderPermission
        store_code = instance.store_code
        if not store_code:
            return

        vendor_type = (
            instance.vendor.service_type
            if instance.vendor and instance.vendor.service_type
            else (instance.vendor.company if instance.vendor else 'Unknown')
        )
        vendor_type = vendor_type.strip() or 'Unknown'

        # Ensure Vendors parent folder exists (may not exist for legacy stores)
        vendors_folder, _ = DocumentFolder.objects.get_or_create(
            store_code=store_code,
            folder_name='Vendors',
            folder_type='vendor',
            defaults={
                'folder_path': f'stores/{store_code}/Vendors',
                'parent_folder': None,
                'vendor_type': None,
            }
        )

        # Create vendor-type subfolder
        folder_type_key = vendor_type.lower().replace(' ', '_')[:20]
        vendor_folder, folder_created = DocumentFolder.objects.get_or_create(
            store_code=store_code,
            folder_path=f'stores/{store_code}/Vendors/{vendor_type}',
            defaults={
                'folder_name': vendor_type,
                'folder_type': folder_type_key,
                'parent_folder': vendors_folder,
                'vendor_type': vendor_type,
            }
        )

        if folder_created:
            base_perms = [
                ('vendors', 'edit'),
                ('admin', 'admin'),
                ('finance', 'view'),
                ('operations', 'view'),
                ('reports', 'view'),
            ]
            if vendor_type.upper() == 'ISP':
                base_perms.append(('isp', 'edit'))
            if 'passive' in vendor_type.lower():
                base_perms.append(('network', 'edit'))

            for role, perm in base_perms:
                FolderPermission.objects.get_or_create(
                    folder=vendor_folder,
                    user_type=role,
                    defaults={'permission': perm}
                )

            print(f"✓ Vendor folder created: {store_code}/Vendors/{vendor_type}")
        else:
            print(f"ℹ Vendor folder already exists: {store_code}/Vendors/{vendor_type}")

    except Exception as e:
        print(f"✗ Error creating vendor folder for VendorTask {instance.pk}: {str(e)}")

