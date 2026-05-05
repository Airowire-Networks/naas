from rest_framework import serializers
from .models import (
    CustomUser, Store, Inventory, Document, DocumentFolder, FolderPermission, DocumentPermission, SiteAssignment,
    DeviceDelivery, DeliveryTracking, FeatureFlag, UserFeatureFlag,
    FortiManagerConfig, FortiManagerSnapshot, FortiManagerSite,
    FortiManagerInterface, FortiManagerRoute,
    ISPProvider, ISPConnection, ISPTask, StoreISPDetail,
    Vendor, VendorTask, PassiveVendorCompletion, PassiveVendorCompletionFile,
    ISPVendorUpload, ISPVendorPic, ISPBilling, ISPBillingFile,
    AdditionalAssetEntry
)

class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField(required=False)
    enabled = serializers.BooleanField(source='is_active', required=False)

    class Meta:
        model = CustomUser
        fields = ['id', 'email', 'full_name', 'first_name', 'last_name', 'phone', 'address', 'user_type', 'enabled', 'username']
        read_only_fields = ['id', 'full_name']

    def get_full_name(self, obj):
        """Return full name as first_name + last_name"""
        return f"{obj.first_name} {obj.last_name}".strip()

    def to_representation(self, instance):
        """Return data in response"""
        ret = super().to_representation(instance)
        ret['enabled'] = instance.is_active
        return ret

    def create(self, validated_data):
        """Handle creating user with full_name splitting"""
        is_active = validated_data.pop('is_active', True)
        
        # Split full_name from request body or use first/last name
        full_name_input = self.initial_data.get('full_name', '')
        if full_name_input:
            parts = full_name_input.split(' ', 1)
            validated_data['first_name'] = parts[0]
            validated_data['last_name'] = parts[1] if len(parts) > 1 else ''
        
        # Ensure email is set as username if username not provided
        if 'username' not in validated_data:
            validated_data['username'] = validated_data.get('email', '').split('@')[0]
        
        user = super().create(validated_data)
        user.is_active = is_active
        user.save()
        return user

    def update(self, instance, validated_data):
        """Handle updating user"""
        is_active = validated_data.pop('is_active', instance.is_active)
        
        # Split full_name from request body if provided
        full_name_input = self.initial_data.get('full_name', '')
        if full_name_input:
            parts = full_name_input.split(' ', 1)
            validated_data['first_name'] = parts[0]
            validated_data['last_name'] = parts[1] if len(parts) > 1 else ''
        
        instance = super().update(instance, validated_data)
        instance.is_active = is_active
        instance.save()
        return instance



class StoreSerializer(serializers.ModelSerializer):
    class Meta:
        model = Store
        fields = '__all__'

class InventorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Inventory
        fields = '__all__'

class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = '__all__'

class FolderPermissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = FolderPermission
        fields = '__all__'

class DocumentPermissionSerializer(serializers.ModelSerializer):
    role_display = serializers.CharField(source='get_role_display', read_only=True)
    operation_display = serializers.CharField(source='get_operation_display', read_only=True)
    
    class Meta:
        model = DocumentPermission
        fields = ['id', 'role', 'role_display', 'operation', 'operation_display', 'enabled', 'created_at', 'updated_at']
        read_only_fields = ['created_at', 'updated_at']

class DocumentFolderSerializer(serializers.ModelSerializer):
    permissions = FolderPermissionSerializer(many=True, read_only=True)
    documents = DocumentSerializer(many=True, read_only=True)
    
    class Meta:
        model = DocumentFolder
        fields = '__all__'

class SiteAssignmentSerializer(serializers.ModelSerializer):
    assigned_to_email = serializers.CharField(source='assigned_to.email', read_only=True, allow_null=True)
    assigned_to_name_display = serializers.SerializerMethodField(read_only=True)
    config_assigned_to_email = serializers.CharField(source='config_assigned_to.email', read_only=True, allow_null=True)
    config_assigned_by_email = serializers.CharField(source='config_assigned_by.email', read_only=True, allow_null=True)

    def get_assigned_to_name_display(self, obj):
        """Return the best available display name for the assigned user."""
        if obj.assigned_to:
            full = f"{obj.assigned_to.first_name} {obj.assigned_to.last_name}".strip()
            return full or obj.assigned_to.email
        return obj.assigned_to_name or ''

    class Meta:
        model = SiteAssignment
        fields = '__all__'

class DeviceDeliverySerializer(serializers.ModelSerializer):
    class Meta:
        model = DeviceDelivery
        fields = '__all__'

class DeliveryTrackingSerializer(serializers.ModelSerializer):
    class Meta:
        model = DeliveryTracking
        fields = '__all__'

class FeatureFlagSerializer(serializers.ModelSerializer):
    class Meta:
        model = FeatureFlag
        fields = '__all__'

class UserFeatureFlagSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserFeatureFlag
        fields = '__all__'

class FortiManagerConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = FortiManagerConfig
        fields = '__all__'
        extra_kwargs = {'password': {'write_only': True}, 'token': {'write_only': True}}

class FortiManagerSnapshotSerializer(serializers.ModelSerializer):
    class Meta:
        model = FortiManagerSnapshot
        fields = '__all__'

class FortiManagerInterfaceSerializer(serializers.ModelSerializer):
    class Meta:
        model = FortiManagerInterface
        fields = '__all__'

class FortiManagerRouteSerializer(serializers.ModelSerializer):
    class Meta:
        model = FortiManagerRoute
        fields = '__all__'

class FortiManagerSiteSerializer(serializers.ModelSerializer):
    interfaces = FortiManagerInterfaceSerializer(many=True, read_only=True, source='fortimanagerinterface_set')
    routes = FortiManagerRouteSerializer(many=True, read_only=True, source='fortimanagerroute_set')
    
    class Meta:
        model = FortiManagerSite
        fields = '__all__'


class ISPProviderSerializer(serializers.ModelSerializer):
    class Meta:
        model = ISPProvider
        fields = '__all__'


class ISPConnectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ISPConnection
        fields = '__all__'


class ISPTaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = ISPTask
        fields = '__all__'


class StoreISPDetailSerializer(serializers.ModelSerializer):
    class Meta:
        model = StoreISPDetail
        fields = '__all__'


class VendorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vendor
        fields = '__all__'


class VendorTaskSerializer(serializers.ModelSerializer):
    vendor_name = serializers.CharField(source='vendor.name', read_only=True)
    vendor_company = serializers.CharField(source='vendor.company', read_only=True)
    
    class Meta:
        model = VendorTask
        fields = '__all__'


class PassiveVendorCompletionFileSerializer(serializers.ModelSerializer):
    """Serializer for individual files in a Passive Vendor completion."""
    
    class Meta:
        model = PassiveVendorCompletionFile
        fields = [
            'id', 'completion', 'file_name', 'file_path', 'file_url',
            'file_type', 'file_category', 'file_size', 'uploaded_at'
        ]
        read_only_fields = ['id', 'file_url', 'uploaded_at']


class ISPVendorPicSerializer(serializers.ModelSerializer):
    class Meta:
        model = ISPVendorPic
        fields = [
            'id', 'store_code', 'isp_line', 'category', 'category_text',
            'file_name', 'file_path', 'file_url', 'file_size', 'uploaded_at'
        ]
        read_only_fields = ['id', 'uploaded_at']


class ISPVendorUploadSerializer(serializers.ModelSerializer):
    """Serializes ISP upload text data with nested pics per line."""
    isp1_pics = serializers.SerializerMethodField()
    isp2_pics = serializers.SerializerMethodField()

    class Meta:
        model = ISPVendorUpload
        fields = [
            'id', 'store_code',
            'isp1_provider', 'isp1_circuit_id', 'isp1_bandwidth', 'isp1_status',
            'isp1_commission_date', 'isp1_billing_cycle', 'isp1_cost', 'isp1_one_time_cost',
            'isp2_provider', 'isp2_circuit_id', 'isp2_bandwidth', 'isp2_status',
            'isp2_commission_date', 'isp2_billing_cycle', 'isp2_cost', 'isp2_one_time_cost',
            'saved_at', 'isp1_pics', 'isp2_pics'
        ]
        read_only_fields = ['id', 'saved_at']

    def get_isp1_pics(self, obj):
        pics = ISPVendorPic.objects.filter(store_code=obj.store_code, isp_line='isp1')
        return ISPVendorPicSerializer(pics, many=True).data

    def get_isp2_pics(self, obj):
        pics = ISPVendorPic.objects.filter(store_code=obj.store_code, isp_line='isp2')
        return ISPVendorPicSerializer(pics, many=True).data


class ISPBillingFileSerializer(serializers.ModelSerializer):
    """Serializes ISP billing attachment files."""
    class Meta:
        model = ISPBillingFile
        fields = [
            'id', 'store_code', 'billing', 'file_name', 'file_path', 'file_url',
            'file_size', 'uploaded_at'
        ]
        read_only_fields = ['id', 'uploaded_at']


class ISPBillingSerializer(serializers.ModelSerializer):
    """Serializes ISP billing records with nested files."""
    files = ISPBillingFileSerializer(many=True, read_only=True)
    saved_by_email = serializers.CharField(source='saved_by.email', read_only=True)

    class Meta:
        model = ISPBilling
        fields = [
            'id', 'store_code', 'notes', 'status',
            'saved_by', 'saved_by_email', 'saved_at', 'files'
        ]
        read_only_fields = ['id', 'saved_by', 'saved_at']


class AdditionalAssetEntrySerializer(serializers.ModelSerializer):
    """Serializes additional asset entries per store."""
    class Meta:
        model = AdditionalAssetEntry
        fields = [
            'id', 'store_code', 'store_name', 'device_type', 'quantity', 'date',
            'note',
            'certificate_type', 'certificate_file_name', 'certificate_file_url',
            'bill_file_name', 'bill_file_url',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class PassiveVendorCompletionSerializer(serializers.ModelSerializer):
    """Serializer for Passive Vendor completion records with nested files."""
    files = PassiveVendorCompletionFileSerializer(many=True, read_only=True)
    completed_by_email = serializers.CharField(source='completed_by.email', read_only=True)
    
    class Meta:
        model = PassiveVendorCompletion
        fields = [
            'id', 'store_code', 'store_name', 'vendor_name',
            'ap_count', 'remarks', 'material_costs',
            'status', 'completed_by', 'completed_by_email',
            'completed_at', 'files'
        ]
        read_only_fields = ['id', 'completed_by', 'completed_at']