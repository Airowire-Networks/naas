# api/admin.py
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import (
    CustomUser, Store, Inventory, Document, SiteAssignment,
    DeviceDelivery, DeliveryTracking, FeatureFlag, UserFeatureFlag,
    FortiManagerConfig, FortiManagerSnapshot, FortiManagerSite,
    FortiManagerInterface, FortiManagerRoute, OTPVerification, PasswordResetToken,
    RolePermission, Vendor, VendorTask
)


@admin.register(RolePermission)
class RolePermissionAdmin(admin.ModelAdmin):
    list_display = ('role', 'permission_count', 'updated_at')
    ordering = ('role',)

    def permission_count(self, obj):
        return len(obj.permissions)
    permission_count.short_description = 'Permission Count'


class CustomUserAdmin(BaseUserAdmin):
    """Custom admin for CustomUser to show user_type field"""
    fieldsets = BaseUserAdmin.fieldsets + (
        ('Role Information', {'fields': ('user_type', 'phone', 'address')}),
    )
    list_display = ('email', 'first_name', 'last_name', 'user_type', 'is_active')
    list_filter = BaseUserAdmin.list_filter + ('user_type',)


admin.site.register(CustomUser, CustomUserAdmin)
admin.site.register(Store)
admin.site.register(Inventory)
admin.site.register(Document)
admin.site.register(SiteAssignment)
admin.site.register(DeviceDelivery)
admin.site.register(DeliveryTracking)
admin.site.register(FeatureFlag)
admin.site.register(UserFeatureFlag)
admin.site.register(FortiManagerConfig)
admin.site.register(FortiManagerSnapshot)
admin.site.register(FortiManagerSite)
admin.site.register(FortiManagerInterface)
admin.site.register(FortiManagerRoute)
admin.site.register(OTPVerification)
admin.site.register(PasswordResetToken)


@admin.register(Vendor)
class VendorAdmin(admin.ModelAdmin):
    list_display = ('company', 'name', 'phone', 'city', 'service_type', 'status', 'created_at')
    list_filter = ('status', 'city', 'service_type')
    search_fields = ('company', 'name', 'city')


@admin.register(VendorTask)
class VendorTaskAdmin(admin.ModelAdmin):
    list_display = ('vendor', 'store_code', 'task_type', 'status', 'payment_status', 'assigned_date')
    list_filter = ('status', 'task_type', 'payment_status')
    search_fields = ('store_code', 'store_name', 'vendor__name', 'vendor__company')
