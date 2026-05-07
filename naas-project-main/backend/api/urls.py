from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'users', views.UserViewSet, basename='user')
router.register(r'stores', views.StoreViewSet, basename='store')
router.register(r'inventory', views.InventoryViewSet, basename='inventory')
router.register(r'documents', views.DocumentViewSet, basename='document')
router.register(r'document-folders', views.DocumentFolderViewSet, basename='document-folder')
router.register(r'folder-permissions', views.FolderPermissionViewSet, basename='folder-permission')
router.register(r'site-assignments', views.SiteAssignmentViewSet, basename='site-assignment')
router.register(r'site_assignments', views.SiteAssignmentViewSet, basename='site-assignment-underscore')  # alias for underscore variant
router.register(r'device-deliveries', views.DeviceDeliveryViewSet, basename='device-delivery')
router.register(r'delivery-tracking', views.DeliveryTrackingViewSet, basename='delivery-tracking')
router.register(r'feature-flags', views.FeatureFlagViewSet, basename='feature-flag')
router.register(r'user-feature-flags', views.UserFeatureFlagViewSet, basename='user-feature-flag')
router.register(r'fortimanager-configs', views.FortiManagerConfigViewSet, basename='fortimanager-config')
router.register(r'fortimanager-snapshots', views.FortiManagerSnapshotViewSet, basename='fortimanager-snapshot')
router.register(r'fortimanager-sites', views.FortiManagerSiteViewSet, basename='fortimanager-site')
router.register(r'fortimanager-interfaces', views.FortiManagerInterfaceViewSet, basename='fortimanager-interface')
router.register(r'fortimanager-routes', views.FortiManagerRouteViewSet, basename='fortimanager-route')
router.register(r'isp-providers', views.ISPProviderViewSet, basename='isp-provider')
router.register(r'isp-connections', views.ISPConnectionViewSet, basename='isp-connection')
router.register(r'isp-tasks', views.ISPTaskViewSet, basename='isp-task')
router.register(r'store-isp-details', views.StoreISPDetailViewSet, basename='store-isp-detail')
router.register(r'vendors', views.VendorViewSet, basename='vendor')
router.register(r'vendor_tasks', views.VendorTaskViewSet, basename='vendor-task')
router.register(r'passive-vendor-completions', views.PassiveVendorCompletionViewSet, basename='passive-vendor-completion')
router.register(r'passive-vendor-completion-files', views.PassiveVendorCompletionFileViewSet, basename='passive-vendor-completion-file')
router.register(r'isp-vendor-uploads', views.ISPVendorUploadViewSet, basename='isp-vendor-upload')
router.register(r'isp-vendor-pics', views.ISPVendorPicViewSet, basename='isp-vendor-pic')
router.register(r'isp-billings', views.ISPBillingViewSet, basename='isp-billing')
router.register(r'isp-billing-files', views.ISPBillingFileViewSet, basename='isp-billing-file')
router.register(r'additional-asset-entries', views.AdditionalAssetEntryViewSet, basename='additional-asset-entry')

urlpatterns = [
    # Auth endpoints
    path('auth/login/', views.auth_login, name='auth-login'),
    path('auth/signup/', views.auth_signup, name='auth-signup'),
    path('auth/logout/', views.auth_logout, name='auth-logout'),
    path('auth/send-otp/', views.auth_send_otp, name='auth-send-otp'),
    path('auth/verify-otp/', views.auth_verify_otp, name='auth-verify-otp'),
    path('auth/reset-password/', views.auth_reset_password, name='auth-reset-password'),
    path('auth/resend-confirmation/', views.auth_resend_confirmation, name='auth-resend-confirmation'),
    path('auth/update-password/', views.auth_update_password, name='auth-update-password'),
    # Store folder initialization (backfill)
    path('document-folders/initialize/', views.initialize_store_folders, name='initialize-store-folders'),
    # Internal folders (all stores) - decoupled from store dropdown
    path('document-folders/internal/', views.get_internal_folders, name='get-internal-folders'),
    # Cleanup: Migrate old "Internal" folders to use store names
    path('document-folders/cleanup-duplicates/', views.cleanup_duplicate_internal_folders, name='cleanup-duplicate-internal-folders'),
    
    # User endpoints
    path('users/me/', views.get_current_user, name='current-user'),
    path('user-roles/', views.user_roles, name='user-roles'),
    path('roles/', views.roles_list, name='roles-list'),
    path('roles/permissions/', views.role_permissions, name='role-permissions'),
    path('documents/permissions/', views.document_permissions, name='document-permissions'),
    path('my-assignments/', views.my_assignments, name='my-assignments'),
    
    # Inventory stats
    path('inventory/stats/', views.inventory_stats, name='inventory-stats'),
    
    # File uploads
    path('upload-floor-plans/', views.upload_floor_plans, name='upload-floor-plans'),
    path('upload-heatmap/', views.upload_heatmap, name='upload-heatmap'),
    
    # Bulk operations
    path('inventory/bulk-create/', views.InventoryViewSet.bulk_create_endpoint, name='inventory-bulk-create'),
    path('delivery-tracking/bulk-create/', views.DeliveryTrackingViewSet.bulk_create_endpoint, name='delivery-tracking-bulk-create'),
    path('delivery-tracking/bulk-delete/', views.DeliveryTrackingViewSet.bulk_delete_endpoint, name='delivery-tracking-bulk-delete'),
    path('fortimanager-interfaces/bulk-create/', views.FortiManagerInterfaceViewSet.bulk_create_endpoint, name='fortimanager-interfaces-bulk-create'),
    path('fortimanager-routes/bulk-create/', views.FortiManagerRouteViewSet.bulk_create_endpoint, name='fortimanager-routes-bulk-create'),
    
    # Subscription & Billing endpoints
    path('subscriptions/billing-data/', views.subscription_billing_data, name='subscription-billing-data'),
    path('subscriptions/process-payment/', views.process_payment, name='process-payment'),
    
    # Router URLs
    path('', include(router.urls)),
]