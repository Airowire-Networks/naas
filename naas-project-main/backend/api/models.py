from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils import timezone
import json

# Custom User model with user-type based access control
class CustomUser(AbstractUser):
    USER_TYPE_CHOICES = [
        ('admin', 'Admin'),
        ('operations', 'Operations'),
        ('finance', 'Finance'),
        ('project_manager', 'Project Manager'),
        ('engineering', 'Engineering'),
        ('vendors', 'Vendors'),
        ('isp', 'ISP Management'),
        ('network', 'Network Operations'),
        ('reports', 'Reports'),
    ]
    email = models.EmailField(unique=True)
    user_type = models.CharField(max_length=20, choices=USER_TYPE_CHOICES, default='engineering')
    phone = models.CharField(max_length=20, blank=True, null=True)
    address = models.CharField(max_length=255, blank=True, null=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.email} ({self.user_type})"


# Role Permissions model — stores permission overrides per role
class RolePermission(models.Model):
    """
    Stores the set of permitted URLs/paths for each role.
    If no RolePermission exists for a role, DEFAULT_ROLE_PERMISSIONS is used as fallback.
    """
    ROLE_CHOICES = [
        ('admin', 'Admin'),
        ('operations', 'Operations'),
        ('finance', 'Finance'),
        ('project_manager', 'Project Manager'),
        ('engineering', 'Engineering'),
        ('vendors', 'Vendors'),
        ('isp', 'ISP Management'),
        ('network', 'Network Operations'),
        ('reports', 'Reports'),
    ]
    
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, unique=True, primary_key=True)
    permissions = models.JSONField(
        default=list, 
        blank=True, 
        help_text="List of permitted URL paths for this role"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Role Permissions"
        ordering = ['role']

    def __str__(self):
        return f"{self.get_role_display()} - {len(self.permissions)} permissions"


# Store model
class Store(models.Model):
    STATUS_CHOICES = [
        ('existing', 'Existing'),
        ('new', 'New'),
        ('cancelled', 'Cancelled'),
        ('active', 'Active'),  # Legacy support
    ]
    
    store_code = models.CharField(max_length=50, unique=True)
    store = models.CharField(max_length=200)
    city = models.CharField(max_length=100, blank=True, null=True)
    location = models.CharField(max_length=200, blank=True)
    address = models.TextField(blank=True, null=True)
    has_floor_plan = models.BooleanField(default=False)
    floor_plan_files = models.JSONField(default=list, blank=True)
    status = models.CharField(max_length=50, choices=STATUS_CHOICES, default='existing')
    cancel_remarks = models.TextField(blank=True, null=True)
    cancelled_at = models.DateTimeField(blank=True, null=True)
    poc_name = models.CharField(max_length=200, blank=True, null=True)
    poc_contact = models.CharField(max_length=50, blank=True, null=True)
    latitude = models.CharField(max_length=50, blank=True, null=True)
    longitude = models.CharField(max_length=50, blank=True, null=True)
    priority = models.CharField(max_length=20, blank=True, null=True)
    site_type = models.CharField(max_length=50, blank=True, null=True)
    role = models.CharField(max_length=100, blank=True, null=True)
    store_folder_path = models.CharField(max_length=500, blank=True, null=True, help_text="Path to store folder in database")
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.store_code} - {self.store}"


# Inventory/Device model
class Inventory(models.Model):
    store_code = models.CharField(max_length=50, blank=True, null=True)
    type = models.CharField(max_length=100, blank=True)
    make = models.CharField(max_length=100, blank=True)
    model = models.CharField(max_length=100, blank=True, null=True)
    serial = models.CharField(max_length=200, unique=True)
    ip_address = models.CharField(max_length=45, blank=True, null=True)
    mac_address = models.CharField(max_length=17, blank=True, null=True)
    in_use = models.BooleanField(default=False)
    assigned_date = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.serial} - {self.make} {self.model}"

    class Meta:
        ordering = ['-created_at']


# Document Folder model - represents folder hierarchy
class DocumentFolder(models.Model):
    FOLDER_TYPE_CHOICES = [
        ('internal', 'Internal'),
        ('vendor', 'Vendor'),
        ('isp', 'ISP'),
        ('passive', 'Passive'),
        ('other', 'Other'),
    ]
    
    store_code = models.CharField(max_length=50)
    folder_name = models.CharField(max_length=255)
    folder_type = models.CharField(max_length=20, choices=FOLDER_TYPE_CHOICES, default='other')
    folder_path = models.CharField(max_length=500)  # e.g. "stores/{store}/Internal" or "stores/{store}/Vendors/ISP"
    parent_folder = models.ForeignKey('self', on_delete=models.CASCADE, null=True, blank=True, related_name='subfolders')
    vendor_type = models.CharField(max_length=50, blank=True, null=True)  # For vendor folders: 'ISP', 'Passive', etc.
    created_at = models.DateTimeField(default=timezone.now)
    
    def __str__(self):
        return f"{self.store_code}/{self.folder_path}"
    
    class Meta:
        unique_together = ('store_code', 'folder_path')
        ordering = ['folder_path']


# Document model
class Document(models.Model):
    file_name = models.CharField(max_length=255)
    file_url = models.CharField(max_length=1000, blank=True)
    store_code = models.CharField(max_length=50, blank=True, null=True)
    folder = models.ForeignKey(DocumentFolder, on_delete=models.SET_NULL, null=True, blank=True, related_name='documents')
    document_type = models.CharField(max_length=50, default='general', blank=True)  # 'internal', 'isp', 'passive', etc.
    uploaded_by = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True, blank=True)
    file_size = models.BigIntegerField(default=0)
    is_shared = models.BooleanField(default=False)
    shared_with = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.file_name

    class Meta:
        ordering = ['-created_at']


# Folder-level permissions
class FolderPermission(models.Model):
    PERMISSION_CHOICES = [
        ('view', 'View'),
        ('edit', 'Edit'),
        ('admin', 'Admin'),
    ]
    
    folder = models.ForeignKey(DocumentFolder, on_delete=models.CASCADE, related_name='permissions')
    user_type = models.CharField(max_length=20)  # 'engineering', 'admin', 'finance', 'vendors', etc.
    permission = models.CharField(max_length=20, choices=PERMISSION_CHOICES)
    
    def __str__(self):
        return f"{self.folder.folder_name} - {self.user_type}: {self.permission}"
    
    class Meta:
        unique_together = ('folder', 'user_type', 'permission')


# Document Operation Permissions model - role-based access control for document operations
class DocumentPermission(models.Model):
    """
    Defines what operations (View, Upload/Create, Edit, Delete, Download) each role can perform.
    Stored per role globally (not per folder) for consistent access control across application.
    
    Example:
      - Admin: Can perform all operations (view, upload, edit, delete, download)
      - Engineering: Can view, upload, edit, delete documents 
      - Finance: Can only view documents (read-only)
      - Operations: Can only view and download
    """
    ROLE_CHOICES = [
        ('admin', 'Admin'),
        ('operations', 'Operations'),
        ('finance', 'Finance'),
        ('project_manager', 'Project Manager'),
        ('engineering', 'Engineering'),
        ('vendors', 'Vendors'),
        ('isp', 'ISP Management'),
        ('network', 'Network Operations'),
        ('reports', 'Reports'),
    ]
    
    OPERATION_CHOICES = [
        ('view', 'View Documents'),
        ('upload', 'Upload/Create Documents'),
        ('edit', 'Edit Documents'),
        ('delete', 'Delete Documents'),
        ('download', 'Download Documents'),
    ]
    
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)
    operation = models.CharField(max_length=20, choices=OPERATION_CHOICES)
    enabled = models.BooleanField(default=True, help_text="Whether this role can perform this operation")
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.get_role_display()} - {self.get_operation_display()}: {'✓' if self.enabled else '✗'}"
    
    class Meta:
        unique_together = ('role', 'operation')
        verbose_name_plural = "Document Permissions"
        ordering = ['role', 'operation']


# Site Assignments
class SiteAssignment(models.Model):
    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('In Progress', 'In Progress'),
        ('Done', 'Done'),
        ('Cancelled', 'Cancelled'),
    ]
    
    CONFIG_STATUS_CHOICES = [
        ('Not Started', 'Not Started'),
        ('In Progress', 'In Progress'),
        ('Completed', 'Completed'),
        ('Live', 'Live'),
    ]
    
    store_code = models.CharField(max_length=50)
    store = models.CharField(max_length=200, blank=True)
    city = models.CharField(max_length=100, blank=True)
    assigned_to = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True, blank=True)
    assigned_to_name = models.CharField(max_length=255, blank=True, null=True, help_text="Free-text assignment name")
    deadline_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=50, choices=STATUS_CHOICES, default="Pending")
    config_status = models.CharField(max_length=50, choices=CONFIG_STATUS_CHOICES, default='Not Started')
    config_assigned_to = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True, blank=True, related_name='config_assignments')
    config_assigned_by = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True, blank=True, related_name='config_assignments_made')
    config_deadline_at = models.DateTimeField(null=True, blank=True)
    aps_needed = models.IntegerField(null=True, blank=True)
    remarks = models.TextField(blank=True, null=True)
    floors = models.IntegerField(null=True, blank=True)
    floor_size = models.CharField(max_length=50, blank=True, null=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.store_code} - {self.city}"

    class Meta:
        ordering = ['-created_at']


# Device Delivery tracking
class DeviceDelivery(models.Model):
    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('In Transit', 'In Transit'),
        ('Delivered', 'Delivered'),
        ('Cancelled', 'Cancelled'),
    ]
    
    store_code = models.CharField(max_length=50)
    device_serial = models.CharField(max_length=200)
    status = models.CharField(max_length=50, choices=STATUS_CHOICES, default='Pending')
    delivered_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.store_code} - {self.device_serial}"


# Delivery Tracking
class DeliveryTracking(models.Model):
    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('In Transit', 'In Transit'),
        ('Delivered', 'Delivered'),
        ('Failed', 'Failed'),
        ('Cancelled', 'Cancelled'),
    ]
    
    store_code = models.CharField(max_length=50)
    tracking_number = models.CharField(max_length=100, unique=True)
    status = models.CharField(max_length=50, choices=STATUS_CHOICES, default='Pending')
    description = models.TextField(blank=True, null=True)
    quantity = models.IntegerField(default=1)
    assigned_to = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True, blank=True)
    scheduled_date = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.tracking_number} - {self.status}"

    class Meta:
        ordering = ['-created_at']


# Feature Flags - Global
class FeatureFlag(models.Model):
    feature_name = models.CharField(max_length=100, unique=True)
    enabled = models.BooleanField(default=False)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.feature_name} ({'enabled' if self.enabled else 'disabled'})"


# User Feature Flags - Per-user overrides
class UserFeatureFlag(models.Model):
    user = models.ForeignKey(CustomUser, on_delete=models.CASCADE)
    feature_name = models.CharField(max_length=100)
    enabled = models.BooleanField(default=False)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.email} - {self.feature_name}"

    class Meta:
        unique_together = ('user', 'feature_name')


# FortiManager Configuration
class FortiManagerConfig(models.Model):
    owner = models.CharField(max_length=100)
    name = models.CharField(max_length=100, default='default')
    base_url = models.URLField()
    token = models.CharField(max_length=500, blank=True, null=True)
    username = models.CharField(max_length=100, blank=True, null=True)
    password = models.CharField(max_length=100, blank=True, null=True)
    info_path = models.CharField(max_length=255, blank=True, null=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.owner} - {self.base_url}"


# FortiManager Snapshot
class FortiManagerSnapshot(models.Model):
    owner = models.CharField(max_length=100)
    raw = models.JSONField(default=dict)
    fetched_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"{self.owner} - {self.fetched_at}"

    class Meta:
        ordering = ['-fetched_at']


# FortiManager Site (from snapshot)
class FortiManagerSite(models.Model):
    snapshot = models.ForeignKey(FortiManagerSnapshot, on_delete=models.CASCADE)
    site_id = models.CharField(max_length=100, blank=True, null=True)
    site_name = models.CharField(max_length=200)
    active_isp = models.CharField(max_length=100, blank=True, null=True)
    status = models.CharField(max_length=50, default='unknown')
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return self.site_name


# FortiManager Interface
class FortiManagerInterface(models.Model):
    site = models.ForeignKey(FortiManagerSite, on_delete=models.CASCADE)
    interface_name = models.CharField(max_length=100)
    ip = models.CharField(max_length=45, blank=True, null=True)
    prefix = models.CharField(max_length=50, blank=True, null=True)
    gateway = models.CharField(max_length=45, blank=True, null=True)
    role = models.CharField(max_length=50, blank=True)
    status = models.CharField(max_length=50, default='unknown')
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"{self.site.site_name} - {self.interface_name}"


# FortiManager Route
class FortiManagerRoute(models.Model):
    site = models.ForeignKey(FortiManagerSite, on_delete=models.CASCADE)
    prefix = models.CharField(max_length=50, blank=True, null=True)
    nexthop = models.CharField(max_length=45, blank=True, null=True)
    interface = models.CharField(max_length=100, blank=True, null=True)
    proto = models.CharField(max_length=50, blank=True)
    metric = models.IntegerField(null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"{self.site.site_name} - {self.prefix}"


# OTP Verification - For login/password reset flows
class OTPVerification(models.Model):
    email = models.EmailField(db_index=True)
    code = models.CharField(max_length=10)
    expires_at = models.DateTimeField()
    attempts = models.IntegerField(default=0)
    created_at = models.DateTimeField(default=timezone.now)
    
    def __str__(self):
        return f"OTP for {self.email}"
    
    class Meta:
        ordering = ['-created_at']
        # Allow multiple OTPs per email at different times
        indexes = [
            models.Index(fields=['email', '-created_at']),
        ]


# Password Reset Token - For password reset flows
class PasswordResetToken(models.Model):
    email = models.EmailField(db_index=True)
    token = models.CharField(max_length=64, unique=True, db_index=True)
    expires_at = models.DateTimeField()
    used = models.BooleanField(default=False)
    created_at = models.DateTimeField(default=timezone.now)
    
    def __str__(self):
        return f"Reset token for {self.email}"
    
    class Meta:
        ordering = ['-created_at']


# ==================== ISP MANAGEMENT MODELS ====================

class ISPProvider(models.Model):
    provider_name = models.CharField(max_length=200)
    contact_person = models.CharField(max_length=200, blank=True, null=True)
    contact_phone = models.CharField(max_length=50, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    city = models.CharField(max_length=100, blank=True, null=True)
    area = models.CharField(max_length=200, blank=True, null=True)
    operational_area = models.CharField(max_length=500, blank=True, null=True)
    service_type = models.CharField(max_length=100, default='ISP')
    cost_50mbps = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    cost_100mbps = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    cost_150mbps = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    otc_charges = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    status = models.CharField(max_length=20, choices=[('Active', 'Active'), ('Inactive', 'Inactive')], default='Active')
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return self.provider_name

    class Meta:
        ordering = ['-created_at']


class ISPConnection(models.Model):
    isp = models.ForeignKey(ISPProvider, on_delete=models.SET_NULL, null=True, blank=True)
    isp_name = models.CharField(max_length=200, blank=True)
    store_code = models.CharField(max_length=100)
    store_name = models.CharField(max_length=200, blank=True)
    circuit_id = models.CharField(max_length=200, blank=True)
    link_type = models.CharField(max_length=50, default='Primary')
    bandwidth = models.CharField(max_length=50, blank=True)
    monthly_cost = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    provisioned_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=[('Active', 'Active'), ('Inactive', 'Inactive'), ('Pending', 'Pending')], default='Active')
    billing_cycle = models.CharField(max_length=50, default='Monthly')
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"{self.store_code} - {self.isp_name}"

    class Meta:
        ordering = ['-created_at']


class ISPTask(models.Model):
    isp = models.ForeignKey(ISPProvider, on_delete=models.SET_NULL, null=True, blank=True)
    isp_name = models.CharField(max_length=200, blank=True)
    store_code = models.CharField(max_length=100)
    task_type = models.CharField(max_length=50, choices=[
        ('Installation', 'Installation'), ('Maintenance', 'Maintenance'),
        ('Upgrade', 'Upgrade'), ('Renewal', 'Renewal')
    ], default='Installation')
    scheduled_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=30, choices=[
        ('Pending', 'Pending'), ('In Progress', 'In Progress'), ('Completed', 'Completed')
    ], default='Pending')
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"{self.store_code} - {self.task_type}"

    class Meta:
        ordering = ['-created_at']


# ==================== VENDOR MANAGEMENT MODELS ====================

class Vendor(models.Model):
    """Model for managing vendor/supplier information"""
    STATUS_CHOICES = [
        ('Active', 'Active'),
        ('Inactive', 'Inactive'),
    ]
    
    company = models.CharField(max_length=200)
    name = models.CharField(max_length=200)
    phone = models.CharField(max_length=20, blank=True, null=True)
    city = models.CharField(max_length=100, blank=True, null=True)
    operational_area = models.CharField(max_length=200, blank=True, null=True)
    service_type = models.CharField(max_length=100, blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Active')
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.company} - {self.name}"

    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = "Vendors"


class VendorTask(models.Model):
    """Model for managing vendor tasks and assignments"""
    TASK_TYPE_CHOICES = [
        ('Onboarding', 'Onboarding'),
        ('Installation', 'Installation'),
        ('Maintenance', 'Maintenance'),
    ]
    
    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('In Progress', 'In Progress'),
        ('Completed', 'Completed'),
        ('Confirmed', 'Confirmed'),
    ]
    
    PAYMENT_STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Paid', 'Paid'),
    ]
    
    vendor = models.ForeignKey(Vendor, on_delete=models.CASCADE, related_name='tasks')
    store_code = models.CharField(max_length=100)
    store_name = models.CharField(max_length=200, blank=True, null=True)
    devices = models.IntegerField(default=0)
    task_type = models.CharField(max_length=50, choices=TASK_TYPE_CHOICES, default='Onboarding')
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='Pending')
    assigned_date = models.DateTimeField(default=timezone.now)
    completion_date = models.DateTimeField(null=True, blank=True)
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default='Pending')
    payment_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.store_code} - {self.task_type}"

    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = "Vendor Tasks"


class StoreISPDetail(models.Model):
    store_code = models.CharField(max_length=100, unique=True)
    isp1_status = models.CharField(max_length=50, default='Pending')
    isp1_provider = models.CharField(max_length=200, blank=True)
    isp1_circuit_id = models.CharField(max_length=200, blank=True)
    isp1_delivery_date = models.DateField(null=True, blank=True)
    isp2_status = models.CharField(max_length=50, default='Pending')
    isp2_provider = models.CharField(max_length=200, blank=True)
    isp2_circuit_id = models.CharField(max_length=200, blank=True)
    isp2_delivery_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"ISP Detail - {self.store_code}"

    class Meta:
        ordering = ['-created_at']


# ==================== PASSIVE VENDOR COMPLETION MODELS ====================

class PassiveVendorCompletion(models.Model):
    """
    Stores completion details and uploaded files for passive vendors.
    Files are linked to a store and can be accessed in Finance Subscription.
    """
    store_code = models.CharField(max_length=50, db_index=True)
    store_name = models.CharField(max_length=200, blank=True)
    vendor_name = models.CharField(max_length=200, blank=True)
    ap_count = models.IntegerField(null=True, blank=True)
    remarks = models.TextField(blank=True, null=True)
    material_costs = models.JSONField(default=dict, blank=True)
    status = models.CharField(
        max_length=20,
        choices=[('pending', 'Pending'), ('completed', 'Completed'), ('verified', 'Verified')],
        default='completed'
    )
    completed_by = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True, blank=True)
    completed_at = models.DateTimeField(default=timezone.now)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.store_code} - Passive Completion"
    
    class Meta:
        ordering = ['-completed_at']
        indexes = [
            models.Index(fields=['store_code', '-completed_at']),
        ]


class PassiveVendorCompletionFile(models.Model):
    """
    Individual files uploaded for passive vendor completion.
    Links files to the PassiveVendorCompletion record.
    """
    FILE_TYPES = [
        ('supporting_evidence', 'Supporting Evidence'),
        ('certificate', 'Certificate'),
        ('test_report', 'Test Report'),
        ('billing', 'Billing'),
    ]
    
    completion = models.ForeignKey(PassiveVendorCompletion, on_delete=models.CASCADE, related_name='files')
    file_name = models.CharField(max_length=255)
    file_url = models.URLField(blank=True)
    file_path = models.CharField(max_length=1000, blank=True)  # Local path for storage
    file_type = models.CharField(max_length=50, choices=FILE_TYPES, default='supporting_evidence')
    file_category = models.CharField(max_length=200, blank=True)  # 'Raw Material Picture', 'FMC Test', etc.
    file_size = models.BigIntegerField(default=0)
    uploaded_at = models.DateTimeField(default=timezone.now)
    
    def __str__(self):
        return f"{self.completion.store_code} - {self.file_name}"
    
    class Meta:
        ordering = ['-uploaded_at']


# ==================== ISP VENDOR UPLOAD MODELS ====================

class ISPVendorUpload(models.Model):
    """
    Stores ISP line text data (provider, circuit, costs, etc.) per store.
    One record per store_code, upserted on save. Enables persistence across page navigation.
    """
    store_code = models.CharField(max_length=100, unique=True, db_index=True)

    # ISP Line 1 details
    isp1_provider = models.CharField(max_length=200, blank=True)
    isp1_circuit_id = models.CharField(max_length=200, blank=True)
    isp1_bandwidth = models.CharField(max_length=50, blank=True)
    isp1_status = models.CharField(max_length=50, blank=True)
    isp1_commission_date = models.CharField(max_length=50, blank=True)
    isp1_billing_cycle = models.CharField(max_length=50, blank=True)
    isp1_cost = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    isp1_one_time_cost = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)

    # ISP Line 2 details
    isp2_provider = models.CharField(max_length=200, blank=True)
    isp2_circuit_id = models.CharField(max_length=200, blank=True)
    isp2_bandwidth = models.CharField(max_length=50, blank=True)
    isp2_status = models.CharField(max_length=50, blank=True)
    isp2_commission_date = models.CharField(max_length=50, blank=True)
    isp2_billing_cycle = models.CharField(max_length=50, blank=True)
    isp2_cost = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    isp2_one_time_cost = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)

    saved_by = models.ForeignKey(
        'CustomUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='isp_uploads'
    )
    saved_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"ISPUpload - {self.store_code}"

    class Meta:
        ordering = ['-saved_at']


class ISPVendorPic(models.Model):
    """
    Stores individually uploaded pictures for ISP vendors per store.
    Linked by store_code and tagged with isp_line (isp1/isp2/site) and category.
    """
    ISP_LINE_CHOICES = [
        ('isp1', 'ISP Line 1'),
        ('isp2', 'ISP Line 2'),
        ('site', 'Site'),
    ]

    store_code = models.CharField(max_length=100, db_index=True)
    isp_line = models.CharField(max_length=10, choices=ISP_LINE_CHOICES, default='site')
    category = models.CharField(max_length=50, default='misc')     # wan, ap, router, cabling, misc, isp-line
    category_text = models.TextField(blank=True)                    # written notes for the category
    file_name = models.CharField(max_length=255)
    file_path = models.CharField(max_length=1000, blank=True)
    file_url = models.CharField(max_length=1000, blank=True)
    file_size = models.BigIntegerField(default=0)
    uploaded_by = models.ForeignKey(
        'CustomUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='isp_pics'
    )
    uploaded_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"ISPPic - {self.store_code}/{self.isp_line}/{self.category} - {self.file_name}"

    class Meta:
        ordering = ['-uploaded_at']


class ISPBilling(models.Model):
    """
    Stores ISP billing information per store.
    One record per store_code, upserted on save. Tracks billing notes and status.
    """
    store_code = models.CharField(max_length=100, unique=True, db_index=True)
    notes = models.TextField(blank=True)
    status = models.CharField(
        max_length=20,
        choices=[('pending', 'Pending'), ('completed', 'Completed'), ('verified', 'Verified')],
        default='pending'
    )
    saved_by = models.ForeignKey(
        'CustomUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='isp_billings'
    )
    saved_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"ISPBilling - {self.store_code}"

    class Meta:
        ordering = ['-saved_at']


class ISPBillingFile(models.Model):
    """
    Stores billing attachment files for ISP vendors.
    Linked to ISPBilling record by store_code.
    """
    store_code = models.CharField(max_length=100, db_index=True)
    billing = models.ForeignKey(
        ISPBilling, on_delete=models.CASCADE, related_name='files', null=True, blank=True
    )
    file_name = models.CharField(max_length=255)
    file_path = models.CharField(max_length=1000, blank=True)
    file_url = models.CharField(max_length=1000, blank=True)
    file_size = models.BigIntegerField(default=0)
    uploaded_by = models.ForeignKey(
        'CustomUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='isp_billing_files'
    )
    uploaded_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"ISPBillingFile - {self.store_code} - {self.file_name}"

    class Meta:
        ordering = ['-uploaded_at']


class AdditionalAssetEntry(models.Model):
    """
    Tracks additional devices (AP, Switch, Firewall, Cables) assigned to a store.
    Includes notes, certificate completion attachment type, and bill attachment.
    """
    DEVICE_CHOICES = [
        ('AP', 'AP (Access Point)'),
        ('Switch', 'Switch'),
        ('Firewall', 'Firewall'),
        ('Cables', 'Cables'),
    ]

    store_code = models.CharField(max_length=100, db_index=True)
    store_name = models.CharField(max_length=255, blank=True)
    device_type = models.CharField(max_length=50, choices=DEVICE_CHOICES)
    quantity = models.PositiveIntegerField(default=1)
    date = models.DateField()
    note = models.TextField(blank=True)

    # Certificate Completion Attachment
    certificate_type = models.CharField(max_length=100, blank=True)   # e.g. "ISO", "Fire Safety"
    certificate_file_name = models.CharField(max_length=255, blank=True)
    certificate_file_path = models.CharField(max_length=1000, blank=True)
    certificate_file_url = models.CharField(max_length=1000, blank=True)

    # Bill Attachment
    bill_file_name = models.CharField(max_length=255, blank=True)
    bill_file_path = models.CharField(max_length=1000, blank=True)
    bill_file_url = models.CharField(max_length=1000, blank=True)

    created_by = models.ForeignKey(
        'CustomUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='additional_assets'
    )
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.store_code} - {self.device_type} x{self.quantity} on {self.date}"

    class Meta:
        ordering = ['-date', 'store_code']