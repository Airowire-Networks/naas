from rest_framework import viewsets, status, permissions
from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from django.contrib.auth import authenticate
from django.views.decorators.csrf import csrf_exempt
from django.db.models import Count, Q
from django.utils.dateparse import parse_datetime
from django.utils import timezone
from django.core.mail import send_mail
from django.conf import settings
from django.core.files.storage import default_storage
from django.core.files.base import ContentFile
from django.http import FileResponse
from api.authentication import BearerTokenAuthentication
from api.store_folder_utils import create_store_folder, save_store_update, get_store_folder_info, list_store_folders
import json
import os
import random
import string
from datetime import datetime, timedelta

from .models import (
    CustomUser, Store, Inventory, Document, DocumentFolder, FolderPermission, DocumentPermission, SiteAssignment,
    DeviceDelivery, DeliveryTracking, FeatureFlag, UserFeatureFlag,
    FortiManagerConfig, FortiManagerSnapshot, FortiManagerSite,
    FortiManagerInterface, FortiManagerRoute, OTPVerification, PasswordResetToken,
    RolePermission, ISPProvider, ISPConnection, ISPTask, StoreISPDetail,
    Vendor, VendorTask, PassiveVendorCompletion, PassiveVendorCompletionFile,
    ISPVendorUpload, ISPVendorPic, ISPBilling, ISPBillingFile,
    AdditionalAssetEntry
)
from .serializers import (
    UserSerializer, StoreSerializer, InventorySerializer, DocumentSerializer, DocumentFolderSerializer, FolderPermissionSerializer,
    SiteAssignmentSerializer, DeviceDeliverySerializer, DeliveryTrackingSerializer,
    FeatureFlagSerializer, UserFeatureFlagSerializer, FortiManagerConfigSerializer,
    FortiManagerSnapshotSerializer, FortiManagerSiteSerializer,
    FortiManagerInterfaceSerializer, FortiManagerRouteSerializer,
    ISPProviderSerializer, ISPConnectionSerializer, ISPTaskSerializer, StoreISPDetailSerializer,
    VendorSerializer, VendorTaskSerializer, PassiveVendorCompletionSerializer, PassiveVendorCompletionFileSerializer,
    ISPVendorUploadSerializer, ISPVendorPicSerializer, ISPBillingSerializer, ISPBillingFileSerializer,
    AdditionalAssetEntrySerializer
)

# ==================== OTP & PASSWORD RESET STORAGE ====================
# NOTE: OTP and password reset tokens are now stored in the database
# using OTPVerification and PasswordResetToken models
# The database provides persistence across server restarts


def generate_otp(length=6):
    """Generate a random 6-digit OTP"""
    return ''.join(random.choices(string.digits, k=length))


def send_email(subject, message, recipient_email):
    """Send email via configured SMTP or log to console for development"""
    print(f"\n{'='*60}")
    print(f"EMAIL NOTIFICATION:")
    print(f"To: {recipient_email}")
    print(f"Subject: {subject}")
    print(f"{message}")
    print(f"{'='*60}\n")
    
    # Check email backend configuration
    email_backend = getattr(settings, 'EMAIL_BACKEND', '')
    print(f"📧 Email Backend: {email_backend}")
    
    # If SMTP is configured, try to send
    if hasattr(settings, 'EMAIL_BACKEND') and 'smtp' in settings.EMAIL_BACKEND.lower():
        try:
            # Check if credentials are configured
            email_user = os.environ.get('EMAIL_USER', '').strip()
            email_password = os.environ.get('EMAIL_PASSWORD', '').strip()
            
            if not email_user or not email_password:
                print(f"⚠️  WARNING: EMAIL_USER or EMAIL_PASSWORD environment variables not set!")
                print(f"   EMAIL_USER: {'SET' if email_user else 'NOT SET'}")
                print(f"   EMAIL_PASSWORD: {'SET' if email_password else 'NOT SET'}")
                print(f"   Email will not be sent. Set these variables to enable SMTP.\n")
                return False
            
            print(f"🔄 Attempting to send email via SMTP to {recipient_email}...")
            send_mail(subject, message, settings.DEFAULT_FROM_EMAIL, [recipient_email], fail_silently=False)
            print(f"✅ Email sent successfully to {recipient_email}\n")
            return True
            
        except Exception as e:
            error_details = f"{type(e).__name__}: {str(e)}"
            print(f"❌ Email send failed: {error_details}")
            import traceback
            traceback.print_exc()
            print()  # Extra blank line for readability
            return False
    else:
        # Console backend - just return success
        print(f"✅ Console backend: Email content printed above\n")
        return True


# Default role permissions (used as fallback when no DB storage is available)
DEFAULT_ROLE_PERMISSIONS = {
    'admin': [
        '/dashboard', '/documents', '/profile', '/upload', '/stores', '/inventory',
        '/delivery', '/labelling', '/subscriptions', '/invoices', '/project-manager',
        '/project-manager/dashboard', '/project-manager/load-site', '/project-manager/device-configurations',
        '/engineering/my-heatmaps', '/engineering/device-configurations',
        '/vendors', '/vendors/overview', '/vendors/board', '/isp-management', '/network-operations', '/reports',
        '/additional-assets', '/stores/add', '/project-operations/store-onboarding',
        '/fortimanager', '/fortimanager/settings', '/fortimanager/monitoring',
        '/users', '/roles', '/sales-management',
    ],
    'operations': ['/dashboard', '/documents', '/profile', '/upload', '/stores', '/stores/add', '/inventory', '/delivery', '/labelling', '/sales-management'],
    'finance': ['/dashboard', '/documents', '/profile', '/upload', '/subscriptions', '/invoices', '/sales-management'],
    'project_manager': ['/dashboard', '/documents', '/profile', '/upload', '/inventory', '/delivery', '/labelling', '/stores', '/stores/add', '/project-manager', '/project-manager/dashboard', '/project-manager/load-site', '/project-manager/device-configurations', '/additional-assets', '/project-operations/store-onboarding', '/vendors/overview', '/vendors/board', '/invoices'],
    'engineering': ['/dashboard', '/documents', '/profile', '/upload', '/engineering/my-heatmaps', '/engineering/device-configurations'],
    'vendors': ['/dashboard', '/documents', '/profile', '/upload', '/vendors', '/vendors/overview', '/vendors/board'],
    'isp': ['/dashboard', '/documents', '/profile', '/upload', '/isp-management'],
    'network': ['/dashboard', '/documents', '/profile', '/upload', '/network-operations'],
    'reports': ['/dashboard', '/documents', '/profile', '/upload', '/reports'],
}


def get_role_permissions(role_name: str) -> list:
    """
    Get the list of permitted URLs for a role.
    Returns DEFAULT_ROLE_PERMISSIONS merged with any DB-stored additions for this role.
    DB records can add extra permissions but cannot silently block default ones.
    Falls back to defaults-only if DB is unavailable.
    """
    defaults = DEFAULT_ROLE_PERMISSIONS.get(role_name, [])
    try:
        role_perm = RolePermission.objects.get(role=role_name)
        if role_perm.permissions:
            # Merge: union of defaults and DB-stored list (DB may add extras; defaults are always included)
            merged = list(dict.fromkeys(defaults + role_perm.permissions))  # preserve order, deduplicate
            return merged
        return defaults
    except RolePermission.DoesNotExist:
        return defaults
    except Exception as e:
        print(f"⚠️ Warning retrieving permissions for {role_name}: {e}")
        print(f"   (If migration hasn't run yet, this is OK. Run: python manage.py migrate)")
        return defaults


class IsAuthenticated(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.auth is not None


class IsAdminUserType(permissions.BasePermission):
    """Allow access only to users with user_type='admin'"""
    def has_permission(self, request, view):
        return (
            request.auth is not None and
            hasattr(request.user, 'user_type') and
            request.user.user_type == 'admin'
        )


# ==================== AUTH ENDPOINTS ====================

@csrf_exempt
@api_view(['POST', 'OPTIONS'])
@authentication_classes([])
@permission_classes([permissions.AllowAny])
def auth_login(request):
    """Login endpoint - returns token"""
    if request.method == 'OPTIONS':
        return Response(status=status.HTTP_200_OK)
    
    try:
        email = request.data.get('email', '').strip()
        password = request.data.get('password', '').strip()
        
        if not email or not password:
            return Response({'detail': 'Email and password required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            user = CustomUser.objects.get(email=email)
        except CustomUser.DoesNotExist:
            return Response({'detail': 'User not found'}, status=status.HTTP_404_NOT_FOUND)
        
        if not user.check_password(password):
            return Response({'detail': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)
        
        token, _ = Token.objects.get_or_create(user=user)
        user_type = user.user_type or 'engineering'
        
        return Response({
            'token': token.key,
            'user': {
                'id': str(user.id),
                'email': user.email,
                'full_name': f"{user.first_name} {user.last_name}".strip() or user.email,
                'enabled': user.is_active,
                'user_type': user_type,
            },
            'permissions': get_role_permissions(user_type)
        })
    except Exception as e:
        print(f"Login error: {str(e)}")
        import traceback
        traceback.print_exc()
        return Response({'detail': f'Server error: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@csrf_exempt
@api_view(['POST', 'OPTIONS'])
@permission_classes([permissions.AllowAny])
def auth_signup(request):
    """Signup endpoint"""
    if request.method == 'OPTIONS':
        return Response(status=status.HTTP_200_OK)

    email = request.data.get('email', '').strip()
    password = request.data.get('password', '').strip()
    full_name = request.data.get('full_name', '').strip()
    user_type = request.data.get('user_type', 'engineering') or 'engineering'
    phone = request.data.get('phone', '') or ''
    address = request.data.get('address', '') or ''

    if not email or not password:
        return Response({'detail': 'Email and password are required'}, status=status.HTTP_400_BAD_REQUEST)

    if CustomUser.objects.filter(email=email).exists():
        return Response({'detail': 'User already exists'}, status=status.HTTP_400_BAD_REQUEST)

    # Validate user_type — accept all 9 department roles
    VALID_USER_TYPES = {
        'admin', 'operations', 'finance', 'project_manager',
        'engineering', 'vendors', 'isp', 'network', 'reports'
    }
    if user_type not in VALID_USER_TYPES:
        user_type = 'engineering'

    # Split full_name into first_name and last_name
    name_parts = full_name.split(' ', 1) if full_name else ['', '']
    first_name = name_parts[0]
    last_name = name_parts[1] if len(name_parts) > 1 else ''

    # Generate a unique username from email prefix
    base_username = email.split('@')[0]
    username = base_username
    counter = 1
    while CustomUser.objects.filter(username=username).exists():
        username = f"{base_username}{counter}"
        counter += 1

    try:
        user = CustomUser.objects.create_user(
            email=email,
            username=username,
            password=password,
            first_name=first_name,
            last_name=last_name,
            user_type=user_type,
            phone=phone or None,
            address=address or None,
        )
        token, _ = Token.objects.get_or_create(user=user)
        user_type = user.user_type or 'engineering'
        return Response({
            'token': token.key,
            'user': {
                'id': str(user.id),
                'email': user.email,
                'full_name': f"{user.first_name} {user.last_name}".strip() or user.email,
                'enabled': user.is_active,
                'user_type': user_type,
            },
            'permissions': get_role_permissions(user_type)
        }, status=status.HTTP_201_CREATED)
    except Exception as e:
        print(f"Signup error: {str(e)}")
        import traceback; traceback.print_exc()
        return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST', 'OPTIONS'])
@permission_classes([IsAuthenticated])
def auth_logout(request):
    """Logout endpoint"""
    if request.method == 'OPTIONS':
        return Response(status=status.HTTP_200_OK)
    
    request.user.auth_token.delete()
    return Response({'success': True})


@csrf_exempt
@api_view(['POST', 'OPTIONS'])
@authentication_classes([])
@permission_classes([permissions.AllowAny])
def auth_send_otp(request):
    """Send OTP via email"""
    print(f"\n🔐 [auth_send_otp] Request received: {request.method}")
    
    if request.method == 'OPTIONS':
        response = Response(status=status.HTTP_200_OK)
        response['Access-Control-Allow-Origin'] = '*'
        response['Access-Control-Allow-Methods'] = 'POST, OPTIONS'
        response['Access-Control-Allow-Headers'] = 'Content-Type'
        return response
    
    try:
        print(f"📥 Request data: {request.data}")
        email = request.data.get('email')
        
        if not email:
            print(f"❌ No email provided")
            return Response({'detail': 'Email is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        print(f"📧 Processing OTP request for: {email}")
        
        # Check if user exists
        try:
            user = CustomUser.objects.get(email=email)
            print(f"✅ User found: {user.email}")
        except CustomUser.DoesNotExist:
            # For security, don't reveal if email exists
            print(f"⚠️  User not found for {email} (returning success for security)")
            return Response({'success': True, 'message': 'OTP sent to email'})
        
        # Generate OTP code
        otp_code = generate_otp()
        print(f"🔐 Generated OTP: {otp_code}")
        
        # Store OTP in database with 10-minute expiration
        otp_record = OTPVerification.objects.create(
            email=email,
            code=otp_code,
            expires_at=timezone.now() + timedelta(minutes=10),
            attempts=0
        )
        print(f"✅ OTP stored in database: {otp_record.id}")
        
        # Send OTP via email
        subject = 'Your NaaS Login Code'
        message = f"""
Welcome to NaaS Platform!

Your one-time login code is: {otp_code}

This code expires in 10 minutes. Do not share it with anyone.

If you didn't request this, you can safely ignore this email.
"""
        print(f"📧 Sending email...")
        email_sent = send_email(subject, message, email)
        
        if not email_sent:
            print(f"⚠️  OTP stored for {email} but email delivery failed")
            print(f"   OTP code for testing: {otp_code}")
        
        print(f"✅ Sending success response to client\n")
        return Response({'success': True, 'message': 'OTP sent to email'})
    
    except Exception as e:
        error_msg = f"{type(e).__name__}: {str(e)}"
        print(f"❌ Error in auth_send_otp: {error_msg}")
        import traceback
        traceback.print_exc()
        print()
        return Response(
            {'detail': f'Server error: {error_msg}'}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@csrf_exempt
@api_view(['POST', 'OPTIONS'])
@permission_classes([permissions.AllowAny])
def auth_verify_otp(request):
    """Verify OTP and return token"""
    if request.method == 'OPTIONS':
        return Response(status=status.HTTP_200_OK)
    
    email = request.data.get('email')
    otp = request.data.get('otp')
    
    if not email or not otp:
        return Response({'detail': 'Email and OTP are required'}, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        # Get the most recent OTP for this email that hasn't expired
        otp_record = OTPVerification.objects.filter(
            email=email,
            expires_at__gt=timezone.now()
        ).latest('created_at')
    except OTPVerification.DoesNotExist:
        return Response({'detail': 'No OTP sent for this email. Please request a new one.'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Check if expired
    if otp_record.expires_at <= timezone.now():
        otp_record.delete()
        return Response({'detail': 'OTP has expired. Please request a new one.'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Check attempts
    if otp_record.attempts >= 5:
        otp_record.delete()
        return Response({'detail': 'Too many failed attempts. Please request a new OTP.'}, status=status.HTTP_429_TOO_MANY_REQUESTS)
    
    # Verify OTP
    if otp.strip() != otp_record.code:
        otp_record.attempts += 1
        otp_record.save()
        return Response({'detail': 'Invalid OTP. Please try again.'}, status=status.HTTP_401_UNAUTHORIZED)
    
    # OTP verified - get user and return token with permissions
    try:
        user = CustomUser.objects.get(email=email)
        token, _ = Token.objects.get_or_create(user=user)
        otp_record.delete()  # Clear used OTP
        user_type = user.user_type or 'engineering'
        return Response({
            'token': token.key,
            'user': {
                'id': str(user.id),
                'email': user.email,
                'full_name': f"{user.first_name} {user.last_name}".strip() or user.email,
                'enabled': user.is_active,
                'user_type': user_type,
            },
            'permissions': get_role_permissions(user_type)
        })
    except CustomUser.DoesNotExist:
        return Response({'detail': 'User not found'}, status=status.HTTP_404_NOT_FOUND)


@csrf_exempt
@api_view(['POST', 'OPTIONS'])
@permission_classes([permissions.AllowAny])
def auth_reset_password(request):
    """Request password reset"""
    if request.method == 'OPTIONS':
        return Response(status=status.HTTP_200_OK)
    
    email = request.data.get('email')
    if not email:
        return Response({'detail': 'Email is required'}, status=status.HTTP_400_BAD_REQUEST)
    
    try:
        user = CustomUser.objects.get(email=email)
    except CustomUser.DoesNotExist:
        # For security, don't reveal if email exists
        return Response({'success': True, 'message': 'Reset link sent to email'})
    
    # Generate reset token
    reset_token = ''.join(random.choices(string.ascii_letters + string.digits, k=32))
    PasswordResetToken.objects.create(
        email=email,
        token=reset_token,
        expires_at=timezone.now() + timedelta(hours=24),
        used=False
    )
    
    # Send reset email
    reset_url = f"localhost:8080/auth?reset_token={reset_token}"
    subject = 'Reset Your NaaS Password'
    message = f"""
We received a request to reset your password.

Click the link below to reset your password:
{reset_url}

This link expires in 24 hours.

If you didn't request this, you can safely ignore this email.
"""
    send_email(subject, message, email)
    
    return Response({'success': True, 'message': 'Reset link sent to email'})


@csrf_exempt
@api_view(['POST', 'OPTIONS'])
@permission_classes([permissions.AllowAny])
def auth_resend_confirmation(request):
    """Resend confirmation email (stub)"""
    if request.method == 'OPTIONS':
        return Response(status=status.HTTP_200_OK)
    
    email = request.data.get('email')
    return Response({'success': True, 'message': 'Confirmation sent'})


@csrf_exempt
@api_view(['POST', 'OPTIONS'])
@permission_classes([permissions.AllowAny])
def auth_update_password(request):
    """Update password"""
    if request.method == 'OPTIONS':
        return Response(status=status.HTTP_200_OK)
    
    token = request.data.get('token')
    new_password = request.data.get('new_password')
    
    try:
        token_obj = Token.objects.get(key=token)
        user = token_obj.user
        user.set_password(new_password)
        user.save()
        return Response({'success': True})
    except Token.DoesNotExist:
        return Response({'detail': 'Invalid token'}, status=status.HTTP_400_BAD_REQUEST)


# ==================== USER ENDPOINTS ====================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_current_user(request):
    """Get current authenticated user including permissions"""
    user = request.user
    user_type = user.user_type or 'engineering'
    return Response({
        'id': str(user.id),
        'email': user.email,
        'full_name': f"{user.first_name} {user.last_name}".strip() or user.email,
        'enabled': user.is_active,
        'user_type': user_type,
        'permissions': get_role_permissions(user_type)
    })


class UserViewSet(viewsets.ModelViewSet):
    queryset = CustomUser.objects.all()
    serializer_class = UserSerializer
    authentication_classes = [BearerTokenAuthentication]

    def get_permissions(self):
        # Admin-only for write operations; any authenticated user can list/read
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAdminUserType()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user_type = self.request.query_params.get('user_type')
        if user_type:
            return CustomUser.objects.filter(user_type=user_type)
        return CustomUser.objects.all()

    def create(self, request, *args, **kwargs):
        try:
            email = request.data.get('email', '').strip()
            full_name = request.data.get('full_name', '').strip()
            phone = request.data.get('phone', '') or ''
            address = request.data.get('address', '') or ''
            user_type = request.data.get('user_type', 'engineering') or 'engineering'
            password = request.data.get('password', '').strip()
            VALID_USER_TYPES = {'admin', 'operations', 'finance', 'project_manager', 'engineering', 'vendors', 'isp', 'network', 'reports'}
            if user_type not in VALID_USER_TYPES:
                user_type = 'engineering'
            enabled = request.data.get('enabled', True)

            if not email:
                return Response({'detail': 'Email is required'}, status=status.HTTP_400_BAD_REQUEST)

            if CustomUser.objects.filter(email=email).exists():
                return Response({'detail': 'A user with this email already exists'}, status=status.HTTP_400_BAD_REQUEST)

            # Generate unique username
            base_username = email.split('@')[0]
            username = base_username
            counter = 1
            while CustomUser.objects.filter(username=username).exists():
                username = f"{base_username}{counter}"
                counter += 1

            # Split full_name
            parts = full_name.split(' ', 1) if full_name else ['', '']
            first_name = parts[0]
            last_name = parts[1] if len(parts) > 1 else ''

            user = CustomUser(
                email=email,
                username=username,
                first_name=first_name,
                last_name=last_name,
                user_type=user_type,
                is_active=bool(enabled),
            )
            # Set phone/address only if columns exist
            try:
                user.phone = phone
                user.address = address
            except AttributeError:
                pass

            # Set password or make unusable
            if password and len(password) >= 6:
                user.set_password(password)
            else:
                user.set_unusable_password()
            user.save()

            return Response({
                'id': str(user.id),
                'email': user.email,
                'full_name': f"{user.first_name} {user.last_name}".strip(),
                'phone': getattr(user, 'phone', ''),
                'address': getattr(user, 'address', ''),
                'user_type': user.user_type or 'engineering',
                'enabled': user.is_active,
            }, status=status.HTTP_201_CREATED)

        except Exception as e:
            import traceback
            traceback.print_exc()
            return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    def partial_update(self, request, *args, **kwargs):
        try:
            user = self.get_object()
            full_name = request.data.get('full_name', '')
            if full_name:
                parts = full_name.split(' ', 1)
                user.first_name = parts[0]
                user.last_name = parts[1] if len(parts) > 1 else ''

            if 'user_type' in request.data:
                ut = request.data['user_type']
                VALID_USER_TYPES = {'admin', 'operations', 'finance', 'project_manager', 'engineering', 'vendors', 'isp', 'network', 'reports'}
                if ut in VALID_USER_TYPES:
                    user.user_type = ut
            if 'email' in request.data:
                user.email = request.data['email']
            if 'enabled' in request.data:
                user.is_active = bool(request.data['enabled'])
            try:
                if 'phone' in request.data:
                    user.phone = request.data['phone'] or ''
                if 'address' in request.data:
                    user.address = request.data['address'] or ''
            except AttributeError:
                pass

            user.save()
            return Response({
                'id': str(user.id),
                'email': user.email,
                'full_name': f"{user.first_name} {user.last_name}".strip(),
                'phone': getattr(user, 'phone', ''),
                'address': getattr(user, 'address', ''),
                'user_type': user.user_type or 'engineering',
                'enabled': user.is_active,
            })
        except Exception as e:
            import traceback
            traceback.print_exc()
            return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def change_password(self, request, pk=None):
        """Allow a user to change their own password"""
        user = self.get_object()
        # Only the user themselves or admin can change the password
        if request.user != user and not (hasattr(request.user, 'user_type') and request.user.user_type == 'admin'):
            return Response({'detail': 'Not allowed'}, status=status.HTTP_403_FORBIDDEN)
        password = request.data.get('password', '').strip()
        if not password or len(password) < 6:
            return Response({'detail': 'Password must be at least 6 characters'}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(password)
        user.save()
        return Response({'success': True})

    def destroy(self, request, *args, **kwargs):
        try:
            user = self.get_object()
            user.delete()
            return Response({'success': True}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_roles(request):
    """Return the list of all available roles/user_types"""
    ROLES = [
        {'name': 'admin', 'label': 'Admin'},
        {'name': 'operations', 'label': 'Operations'},
        {'name': 'finance', 'label': 'Finance'},
        {'name': 'project_manager', 'label': 'Project Manager'},
        {'name': 'engineering', 'label': 'Engineering'},
        {'name': 'vendors', 'label': 'Vendors'},
        {'name': 'isp', 'label': 'ISP Management'},
        {'name': 'network', 'label': 'Network Operations'},
        {'name': 'reports', 'label': 'Reports'},
    ]
    return Response(ROLES)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def roles_list(request):
    """Return all roles with descriptions for the Roles Management page"""
    ROLES = [
        {'name': 'admin', 'label': 'Admin', 'description': 'Full access to all modules and settings.'},
        {'name': 'operations', 'label': 'Operations', 'description': 'Access to Stores, Inventory, Delivery and Labelling.'},
        {'name': 'finance', 'label': 'Finance', 'description': 'Access to Subscriptions and Invoices.'},
        {'name': 'project_manager', 'label': 'Project Manager', 'description': 'Access to Project Operations, Heatmaps and Device Configurations.'},
        {'name': 'engineering', 'label': 'Engineering', 'description': 'Access to My Heatmaps and Device Configurations.'},
        {'name': 'vendors', 'label': 'Vendors', 'description': 'Access to Vendor Management and Vendor Board.'},
        {'name': 'isp', 'label': 'ISP Management', 'description': 'Access to ISP Management.'},
        {'name': 'network', 'label': 'Network Operations', 'description': 'Access to Network Operations.'},
        {'name': 'reports', 'label': 'Reports', 'description': 'Access to Reports.'},
    ]
    return Response(ROLES)



@api_view(['GET', 'PATCH'])
@permission_classes([IsAuthenticated])
def role_permissions(request):
    """
    Get all role permissions from database or defaults.
    PATCH to update/save permissions for a specific role.
    """
    if request.method == 'GET':
        # Build response with all roles' permissions (from DB or defaults)
        response = {}
        for role_name in DEFAULT_ROLE_PERMISSIONS.keys():
            response[role_name] = get_role_permissions(role_name)
        return Response(response)

    if request.method == 'PATCH':
        # Update permissions for one or more roles
        # Expected format: { 'role_name': ['permission1', 'permission2', ...], ... }
        updated = request.data
        if not isinstance(updated, dict):
            return Response({'error': 'Expected a JSON object mapping role names to permission arrays'}, status=status.HTTP_400_BAD_REQUEST)
        
        saved_roles = {}
        errors = {}
        
        for role_name, perms in updated.items():
            # Validate role name
            if role_name not in DEFAULT_ROLE_PERMISSIONS:
                errors[role_name] = f"Unknown role: {role_name}"
                continue
            
            # Validate permissions is a list
            if not isinstance(perms, list):
                errors[role_name] = f"Expected list of permissions, got {type(perms).__name__}"
                continue
            
            try:
                # Create or update RolePermission in DB
                role_perm, created = RolePermission.objects.update_or_create(
                    role=role_name,
                    defaults={'permissions': perms}
                )
                saved_roles[role_name] = perms
            except Exception as e:
                errors[role_name] = f"Failed to save: {str(e)}"
        
        return Response({
            'message': 'Permissions updated successfully' if not errors else 'Permissions partially updated',
            'saved': saved_roles,
            'errors': errors if errors else None
        })


@api_view(['GET', 'PATCH'])
@permission_classes([IsAuthenticated])
def document_permissions(request):
    """
    Get or manage document operation permissions per role.
    GET: Returns matrix of all roles and their document operation permissions (view, upload, edit, delete, download).
    PATCH: Update document permissions for specific roles.
    """
    if request.method == 'GET':
        # Return matrix: { role: { operation: enabled, ... }, ... }
        roles = ['admin', 'operations', 'finance', 'project_manager', 'engineering', 'vendors', 'isp', 'network', 'reports']
        response = {}
        
        for role in roles:
            perms = {}
            operations = ['view', 'upload', 'edit', 'delete', 'download']
            
            for op in operations:
                doc_perm = DocumentPermission.objects.filter(role=role, operation=op).first()
                # If not found, use defaults (admin has all, others have limited)
                if doc_perm:
                    perms[op] = doc_perm.enabled
                else:
                    # Default permissions
                    if role == 'admin':
                        perms[op] = True
                    elif role in ['engineering', 'project_manager']:
                        perms[op] = True  # Engineers and PMs can do everything
                    elif role in ['vendors', 'isp', 'network']:
                        perms[op] = op != 'delete'  # Vendors can't delete
                    elif role in ['finance', 'operations', 'reports']:
                        perms[op] = op == 'view'  # View-only roles
                    else:
                        perms[op] = False
            
            response[role] = perms
        
        return Response(response)
    
    if request.method == 'PATCH':
        # Update document permissions for roles
        # Expected format: { role: { operation: enabled, ... }, ... }
        updated = request.data
        if not isinstance(updated, dict):
            return Response({'error': 'Expected a JSON object mapping roles to permission objects'}, status=status.HTTP_400_BAD_REQUEST)
        
        saved = {}
        errors = {}
        
        for role, ops in updated.items():
            if role not in ['admin', 'operations', 'finance', 'project_manager', 'engineering', 'vendors', 'isp', 'network', 'reports']:
                errors[role] = f"Unknown role: {role}"
                continue
            
            if not isinstance(ops, dict):
                errors[role] = f"Expected dict of operations, got {type(ops).__name__}"
                continue
            
            saved[role] = {}
            
            for operation, enabled in ops.items():
                if operation not in ['view', 'upload', 'edit', 'delete', 'download']:
                    errors[role] = errors.get(role, []) + [f"Unknown operation: {operation}"]
                    continue
                
                try:
                    doc_perm, created = DocumentPermission.objects.update_or_create(
                        role=role,
                        operation=operation,
                        defaults={'enabled': bool(enabled)}
                    )
                    saved[role][operation] = doc_perm.enabled
                except Exception as e:
                    errors[role] = errors.get(role, []) + [f"Failed to save {operation}: {str(e)}"]
        
        return Response({
            'message': 'Document permissions updated successfully' if not errors else 'Document permissions partially updated',
            'saved': saved,
            'errors': errors if errors else None
        })




class StoreViewSet(viewsets.ModelViewSet):
    queryset = Store.objects.all()
    serializer_class = StoreSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'store_code'
    
    def get_queryset(self):
        status_filter = self.request.query_params.get('status')
        if status_filter:
            return Store.objects.filter(status=status_filter)
        return Store.objects.all()
    
    def create(self, request, *args, **kwargs):
        """Create a new store and initialize its folder structure"""
        response = super().create(request, *args, **kwargs)
        
        if response.status_code == status.HTTP_201_CREATED:
            store_code = response.data.get('store_code')
            
            # Create filesystem folder structure for the new store
            folder_path = create_store_folder(store_code)
            
            if folder_path:
                # Update the store record with folder path
                try:
                    store = Store.objects.get(store_code=store_code)
                    store.store_folder_path = folder_path
                    store.save()
                    response.data['store_folder_path'] = folder_path
                    response.data['message'] = f"Store created successfully with folder: {folder_path}"
                except Store.DoesNotExist:
                    response.data['warning'] = f"Store folder created but couldn't update record: {folder_path}"
            else:
                response.data['warning'] = "Store created but folder creation failed"

            # Create DocumentFolder DB records (Internal + Vendors) so the
            # Documents page can immediately show folders for this store
            try:
                create_store_folder_structure(store_code)
            except Exception as e:
                response.data['folder_structure_warning'] = f"Document folder structure creation failed: {str(e)}"
            
            # Save creation record to history
            save_store_update(store_code, request.data, 'create')
        
        return response
    
    def update(self, request, *args, **kwargs):
        """Update a store and save changes to its folder"""
        store_code = kwargs.get('store_code') or self.kwargs.get('store_code')
        
        # Track what fields are being changed
        original_store = Store.objects.get(store_code=store_code)
        changes = {}
        
        for key, value in request.data.items():
            original_value = getattr(original_store, key, None)
            if original_value != value:
                changes[key] = {
                    'old_value': str(original_value),
                    'new_value': str(value)
                }
        
        response = super().update(request, *args, **kwargs)
        
        if response.status_code in [status.HTTP_200_OK, status.HTTP_202_ACCEPTED]:
            # Save update record to history
            if changes:
                save_store_update(store_code, changes, 'update')
                response.data['changes_saved'] = True
        
        return response
    
    @action(detail=False, methods=['GET'])
    def folder_info(self, request):
        """Get information about store folders"""
        store_code = request.query_params.get('store_code')
        
        if store_code:
            # Get info for specific store
            info = get_store_folder_info(store_code)
            if info:
                return Response({'status': 'success', 'data': info})
            else:
                return Response(
                    {'status': 'not_found', 'message': f'No folder found for store {store_code}'},
                    status=status.HTTP_404_NOT_FOUND
                )
        else:
            # List all store folders
            folders = list_store_folders()
            return Response({'status': 'success', 'folders': folders, 'count': len(folders)})
    
    @action(detail=True, methods=['POST'])
    def create_folder(self, request, store_code=None):
        """Manually create folder for a store (if not already created)"""
        try:
            store = Store.objects.get(store_code=store_code)
            
            # Check if folder already exists
            if store.store_folder_path:
                return Response(
                    {'status': 'exists', 'message': 'Folder already created', 'path': store.store_folder_path},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Create folder
            folder_path = create_store_folder(store_code)
            
            if folder_path:
                store.store_folder_path = folder_path
                store.save()
                return Response({
                    'status': 'success',
                    'message': 'Folder created successfully',
                    'path': folder_path
                })
            else:
                return Response(
                    {'status': 'error', 'message': 'Failed to create folder'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
        
        except Store.DoesNotExist:
            return Response(
                {'status': 'not_found', 'message': f'Store {store_code} not found'},
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=True, methods=['GET'])
    def folder_summary(self, request, store_code=None):
        """Get complete folder summary including metadata, files, and history"""
        try:
            # Check authorization
            user = request.user
            if not user.user_type in ['admin', 'operations', 'project_manager']:
                return Response(
                    {'status': 'forbidden', 'message': 'Permission denied to view store folders'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            store = Store.objects.get(store_code=store_code)
            
            # Import here to get updated functions
            from api.store_folder_utils import get_store_folder_summary
            
            summary = get_store_folder_summary(store_code)
            
            if summary:
                return Response({'status': 'success', 'data': summary})
            else:
                return Response(
                    {'status': 'not_found', 'message': f'Folder not found for store {store_code}'},
                    status=status.HTTP_404_NOT_FOUND
                )
        
        except Store.DoesNotExist:
            return Response(
                {'status': 'not_found', 'message': f'Store {store_code} not found'},
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=True, methods=['GET'])
    def folder_contents(self, request, store_code=None):
        """List contents of a store folder or subfolder"""
        try:
            # Check authorization
            user = request.user
            if not user.user_type in ['admin', 'operations', 'project_manager']:
                return Response(
                    {'status': 'forbidden', 'message': 'Permission denied'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            store = Store.objects.get(store_code=store_code)
            
            # Get subfolder from query params
            subfolder = request.query_params.get('subfolder', '')
            
            from api.store_folder_utils import list_folder_contents
            
            contents = list_folder_contents(store_code, subfolder)
            
            if 'error' in contents:
                return Response(contents, status=status.HTTP_400_BAD_REQUEST)
            
            return Response({'status': 'success', 'data': contents})
        
        except Store.DoesNotExist:
            return Response(
                {'status': 'not_found', 'message': f'Store {store_code} not found'},
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=True, methods=['GET'])
    def folder_file(self, request, store_code=None):
        """Get contents of a specific file in store folder"""
        try:
            # Check authorization
            user = request.user
            if not user.user_type in ['admin', 'operations', 'project_manager']:
                return Response(
                    {'status': 'forbidden', 'message': 'Permission denied'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            store = Store.objects.get(store_code=store_code)
            
            # Get file path from query params
            file_path = request.query_params.get('path', '')
            
            if not file_path:
                return Response(
                    {'status': 'error', 'message': 'File path required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            from api.store_folder_utils import get_file_content
            
            content, error = get_file_content(store_code, file_path)
            
            if error:
                return Response(
                    {'status': 'error', 'message': error},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            return Response({
                'status': 'success',
                'path': file_path,
                'content': content
            })
        
        except Store.DoesNotExist:
            return Response(
                {'status': 'not_found', 'message': f'Store {store_code} not found'},
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=True, methods=['GET'])
    def history_records(self, request, store_code=None):
        """Get all history records (change log) for a store"""
        try:
            # Check authorization
            user = request.user
            if not user.user_type in ['admin', 'operations', 'project_manager']:
                return Response(
                    {'status': 'forbidden', 'message': 'Permission denied'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            store = Store.objects.get(store_code=store_code)
            
            from api.store_folder_utils import get_history_records
            
            records = get_history_records(store_code)
            
            return Response({
                'status': 'success',
                'store_code': store_code,
                'total_records': len(records),
                'records': records
            })
        
        except Store.DoesNotExist:
            return Response(
                {'status': 'not_found', 'message': f'Store {store_code} not found'},
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=True, methods=['GET'])
    def download_file(self, request, store_code=None):
        """Download a file from store folder"""
        try:
            # Check authorization - only admin and operations
            user = request.user
            if not user.user_type in ['admin', 'operations']:
                return Response(
                    {'status': 'forbidden', 'message': 'Only admins and operations can download'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            store = Store.objects.get(store_code=store_code)
            
            # Get file path from query params
            file_path = request.query_params.get('path', '')
            
            if not file_path:
                return Response(
                    {'status': 'error', 'message': 'File path required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            from api.store_folder_utils import validate_store_code
            from django.http import FileResponse
            
            # Validate store code
            if not validate_store_code(store_code):
                return Response(
                    {'status': 'error', 'message': 'Invalid store code'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Prevent directory traversal
            if '..' in file_path or file_path.startswith('/'):
                return Response(
                    {'status': 'error', 'message': 'Invalid path'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            base_folder = f"stores/{store_code}"
            full_path = f"{base_folder}/{file_path}".rstrip('/')
            
            # Verify path is within store folder
            if not full_path.startswith(base_folder):
                return Response(
                    {'status': 'error', 'message': 'Access denied'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Check if file exists
            if not default_storage.exists(full_path):
                return Response(
                    {'status': 'error', 'message': 'File not found'},
                    status=status.HTTP_404_NOT_FOUND
                )
            
            # Open and return file
            file_obj = default_storage.open(full_path, 'rb')
            filename = file_path.split('/')[-1]
            
            response = FileResponse(file_obj)
            response['Content-Disposition'] = f'attachment; filename="{filename}"'
            return response
        
        except Store.DoesNotExist:
            return Response(
                {'status': 'not_found', 'message': f'Store {store_code} not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            return Response(
                {'status': 'error', 'message': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )




class InventoryViewSet(viewsets.ModelViewSet):
    queryset = Inventory.objects.all()
    serializer_class = InventorySerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        queryset = Inventory.objects.all()
        store_code = self.request.query_params.get('store_code')
        in_use = self.request.query_params.get('in_use')
        device_type = self.request.query_params.get('type')
        
        if store_code:
            queryset = queryset.filter(store_code=store_code)
        if in_use:
            queryset = queryset.filter(in_use=in_use.lower() == 'true')
        if device_type:
            types = device_type.split(',')
            queryset = queryset.filter(type__in=types)
        
        return queryset
    
    @staticmethod
    def bulk_create_endpoint(request):
        """Handle bulk create for inventory items"""
        if request.method == 'POST':
            # Handle both { items: [...] } and plain [...] formats
            data = request.data
            if isinstance(data, dict) and 'items' in data:
                data = data['items']
            if not isinstance(data, list):
                data = [data]
            
            serializer = InventorySerializer(data=data, many=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        return Response({'detail': 'Method not allowed'}, status=status.HTTP_405_METHOD_NOT_ALLOWED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def inventory_stats(request):
    """Get inventory statistics"""
    total = Inventory.objects.count()
    in_use = Inventory.objects.filter(in_use=True).count()
    available = Inventory.objects.filter(in_use=False).count()
    by_type = list(Inventory.objects.values('type').annotate(count=Count('id')))
    
    return Response({
        'total': total,
        'in_use': in_use,
        'available': available,
        'by_type': by_type
    })


# ==================== DOCUMENT ENDPOINTS ====================

def check_folder_permission(user, folder, permission='view'):
    """
    Check if user has the required permission on a folder.
    Returns True if has permission or is admin, False otherwise.
    """
    if user.is_staff or user.is_superuser:
        return True

    user_type = getattr(user, 'user_type', None) or 'vendors'

    # Users with user_type='admin' always have full access
    if user_type == 'admin':
        return True

    try:
        perm = FolderPermission.objects.filter(
            folder=folder,
            user_type=user_type
        ).first()

        if not perm:
            return False

        # Permission hierarchy: admin > edit > view
        if permission == 'view':
            return perm.permission in ['view', 'edit', 'admin']
        elif permission == 'edit':
            return perm.permission in ['edit', 'admin']
        elif permission == 'admin':
            return perm.permission == 'admin'

        return False
    except Exception as e:
        print(f"Error checking folder permission: {str(e)}")
        return False


def check_document_operation_permission(user, operation):
    """
    Check if the user's role has permission for a document operation
    (view, upload, edit, delete, download) from the DocumentPermission table.
    Falls back to safe defaults if the table has no record.
    """
    role = getattr(user, 'user_type', None) or 'vendors'

    # Default permissions per role (fallback when no DB record)
    defaults = {
        'admin':           {'view': True,  'upload': True,  'edit': True,  'delete': True,  'download': True},
        'engineering':     {'view': True,  'upload': True,  'edit': True,  'delete': True,  'download': True},
        'project_manager': {'view': True,  'upload': True,  'edit': True,  'delete': True,  'download': True},
        'vendors':         {'view': True,  'upload': True,  'edit': True,  'delete': False, 'download': True},
        'isp':             {'view': True,  'upload': True,  'edit': True,  'delete': False, 'download': True},
        'network':         {'view': True,  'upload': True,  'edit': True,  'delete': False, 'download': True},
        'finance':         {'view': True,  'upload': False, 'edit': False, 'delete': False, 'download': False},
        'operations':      {'view': True,  'upload': False, 'edit': False, 'delete': False, 'download': False},
        'reports':         {'view': True,  'upload': False, 'edit': False, 'delete': False, 'download': False},
    }

    try:
        perm = DocumentPermission.objects.filter(role=role, operation=operation).first()
        if perm is not None:
            return perm.enabled
    except Exception:
        pass

    # Fall back to defaults
    return defaults.get(role, {}).get(operation, False)


class DocumentViewSet(viewsets.ModelViewSet):
    queryset = Document.objects.all()
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        store_code = self.request.query_params.get('store_code')
        folder_id = self.request.query_params.get('folder_id')

        # Enforce view permission — return empty queryset if denied
        if not check_document_operation_permission(self.request.user, 'view'):
            return Document.objects.none()

        queryset = Document.objects.all()

        if store_code:
            queryset = queryset.filter(store_code=store_code)

        if folder_id:
            queryset = queryset.filter(folder_id=int(folder_id))

        return queryset
    
    def perform_create(self, serializer):
        # Check if uploading to a specific folder
        folder_id = self.request.data.get('folder_id') or self.request.data.get('folder')
        
        if folder_id:
            try:
                folder = DocumentFolder.objects.get(id=int(folder_id))
                
                # Check user has edit permission on folder
                if not check_folder_permission(self.request.user, folder, 'edit'):
                    raise PermissionError("You do not have permission to upload to this folder")
                
                serializer.save(uploaded_by=self.request.user, folder=folder)
            except DocumentFolder.DoesNotExist:
                raise ValueError("Folder not found")
        else:
            serializer.save(uploaded_by=self.request.user)

    def destroy(self, request, *args, **kwargs):
        # Enforce delete permission
        if not check_document_operation_permission(request.user, 'delete'):
            return Response(
                {'error': 'You do not have permission to delete documents'},
                status=status.HTTP_403_FORBIDDEN
            )
        return super().destroy(request, *args, **kwargs)

    def create(self, request, *args, **kwargs):
        # Enforce upload permission
        if not check_document_operation_permission(request.user, 'upload'):
            return Response(
                {'error': 'You do not have permission to upload documents'},
                status=status.HTTP_403_FORBIDDEN
            )

        file = request.FILES.get('file')
        store_code = request.data.get('store_code')
        folder_id = request.data.get('folder_id') or request.data.get('folder')
        
        if not file:
            return Response(
                {'error': 'No file provided'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # If folder is specified, verify user has permission
        if folder_id:
            try:
                folder = DocumentFolder.objects.get(id=int(folder_id))
                if not check_folder_permission(request.user, folder, 'edit'):
                    return Response(
                        {'error': 'You do not have permission to upload to this folder'},
                        status=status.HTTP_403_FORBIDDEN
                    )
                # Use folder's store code
                store_code = folder.store_code
            except DocumentFolder.DoesNotExist:
                return Response(
                    {'error': 'Folder not found'},
                    status=status.HTTP_404_NOT_FOUND
                )
        
        if not store_code:
            return Response(
                {'error': 'store_code is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Save file
        save_path = f'documents/{store_code}/{file.name}'
        saved_path = default_storage.save(save_path, file)
        file_url = f'/media/{saved_path}'
        
        # Prepare data for serializer
        data = request.data.dict() if hasattr(request.data, 'dict') else dict(request.data)
        data['file_url'] = file_url
        data['file_name'] = file.name
        data['file_size'] = file.size
        data['store_code'] = store_code
        
        if folder_id:
            data['folder'] = folder_id
        
        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        
        return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_floor_plans(request):
    """Upload floor plan files"""
    store_code = request.POST.get('store_code')
    files = request.FILES.getlist('file')
    
    uploaded_files = []
    for file in files:
        # Save file to disk
        save_path = f'floor_plans/{store_code}/{file.name}'
        saved_path = default_storage.save(save_path, file)
        file_url = f'/media/{saved_path}'

        document = Document.objects.create(
            file_name=file.name,
            file_url=file_url,
            store_code=store_code,
            uploaded_by=request.user
        )
        uploaded_files.append({
            'name': file.name,
            'path': file_url,
            'url': file_url
        })
    
    return Response(uploaded_files, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_heatmap(request):
    """Upload a heatmap file for a site assignment and return its URL."""
    file = request.FILES.get('file')
    assignment_id = request.POST.get('assignment_id', '')
    if not file:
        return Response({'error': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)

    # Build a unique path to avoid collisions
    ext = os.path.splitext(file.name)[1]
    filename = f'heatmaps/{assignment_id}_{file.name}'
    saved_path = default_storage.save(filename, ContentFile(file.read()))
    file_url = default_storage.url(saved_path)
    # Ensure absolute URL for relative paths
    if file_url.startswith('/media'):
        file_url = file_url  # caller prepends host if needed
    return Response({'url': file_url, 'name': file.name}, status=status.HTTP_201_CREATED)


# ==================== DOCUMENT FOLDER MANAGEMENT UTILITIES ====================

def create_store_folder_structure(store_code):
    """
    Create default folder structure for a store.
    Creates: One store-specific folder (named by store name) with type='internal' for grouping,
    and a Vendors parent folder.
    Store folders are grouped under the virtual 'Internal' category on the frontend.
    """
    try:
        # Get the store to use its display name
        try:
            store = Store.objects.get(store_code=store_code)
            folder_display_name = store.store  # Use actual store name
        except Store.DoesNotExist:
            folder_display_name = store_code  # Fallback to code if store not found

        # ── Store folder (type='internal', named by store) ──────────────
        # Frontend will group these under a virtual "Internal" category
        internal_folder, created = DocumentFolder.objects.get_or_create(
            store_code=store_code,
            folder_name=folder_display_name,  # Store name (e.g. "Manhattan Store")
            folder_type='internal',           # Grouping type for frontend
            defaults={
                'folder_path': f'stores/{store_code}/{folder_display_name}',
                'parent_folder': None,
                'vendor_type': None,
            }
        )

        # Always ensure permissions exist (get_or_create is idempotent)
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

        # ── Vendors parent folder ────────────────────────────────────────
        vendors_folder, vendors_created = DocumentFolder.objects.get_or_create(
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

        return internal_folder, vendors_folder
    except Exception as e:
        print(f"Error creating store folder structure for {store_code}: {str(e)}")
        return None, None


def create_vendor_folder(store_code, vendor_type):
    """
    Create vendor-specific subfolder under Vendors.
    Called when a new vendor is added to a store.
    vendor_type should be 'ISP', 'Passive', etc.
    """
    try:
        # Get or create Vendors parent folder
        vendors_folder = DocumentFolder.objects.get(
            store_code=store_code,
            folder_name='Vendors',
            folder_type='vendor',
            parent_folder=None
        )
        
        # Create vendor-specific folder
        folder_name = f"{vendor_type}"
        vendor_folder, created = DocumentFolder.objects.get_or_create(
            store_code=store_code,
            folder_name=folder_name,
            folder_type=vendor_type.lower(),
            parent_folder=vendors_folder,
            defaults={
                'folder_path': f'stores/{store_code}/Vendors/{vendor_type}',
                'vendor_type': vendor_type,
            }
        )
        
        if created:
            # Vendors can edit their own folders
            FolderPermission.objects.get_or_create(
                folder=vendor_folder,
                user_type='vendors',
                defaults={'permission': 'edit'}
            )
            # Admin can view all vendor folders
            FolderPermission.objects.get_or_create(
                folder=vendor_folder,
                user_type='admin',
                defaults={'permission': 'view'}
            )
        
        return vendor_folder
    except DocumentFolder.DoesNotExist:
        print(f"Vendors folder not found for store {store_code}")
        return None
    except Exception as e:
        print(f"Error creating vendor folder for {store_code}/{vendor_type}: {str(e)}")
        return None




# ==================== STORE FOLDER INIT ENDPOINT ====================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def initialize_store_folders(request):
    """
    Ensure the standard Internal + Vendors folder structure exists for one or
    all stores.  Call with { "store_code": "X" } to target a single store, or
    omit store_code to backfill every store.
    Safe to call repeatedly — uses get_or_create internally.
    """
    store_code = request.data.get('store_code')

    if store_code:
        store_codes = [store_code]
    else:
        store_codes = list(Store.objects.values_list('store_code', flat=True))

    created_count = 0
    for code in store_codes:
        internal, vendors = create_store_folder_structure(code)
        if internal and vendors:
            created_count += 1

    return Response({
        'ok': True,
        'stores_processed': len(store_codes),
        'folder_structures_created_or_verified': created_count,
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_internal_folders(request):
    """
    Fetch all folders marked as folder_type='internal' across all stores.
    This decouples Internal folder viewing from store selection.
    """
    try:
        # Get all internal folders (no store_code filter)
        internal_folders = DocumentFolder.objects.filter(
            folder_type='internal',
            parent_folder=None  # Root-level internal folders only
        ).order_by('store_code', 'folder_name')
        
        serializer = DocumentFolderSerializer(internal_folders, many=True)
        return Response(serializer.data)
    except Exception as e:
        return Response(
            {'error': f'Failed to fetch internal folders: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def cleanup_duplicate_internal_folders(request):
    """
    Migration endpoint: Clean up old "Internal" folders by renaming them to store names.
    This fixes the issue where each store had a folder literally named "Internal".
    Safe to run multiple times - only migrates folders that still have the old naming.
    """
    if not request.user.is_staff:  # Only admins
        return Response({'error': 'Admin only'}, status=status.HTTP_403_FORBIDDEN)
    
    try:
        migrated_count = 0
        
        # Find all folders with the old naming (folder_name='Internal', folder_type='internal')
        old_internal_folders = DocumentFolder.objects.filter(
            folder_name='Internal',
            folder_type='internal',
            parent_folder=None
        )
        
        for folder in old_internal_folders:
            try:
                # Get the store to use its name
                store = Store.objects.get(store_code=folder.store_code)
                new_name = store.store
                
                # Update folder name and path
                folder.folder_name = new_name
                folder.folder_path = f'stores/{folder.store_code}/{new_name}'
                folder.save()
                migrated_count += 1
            except Store.DoesNotExist:
                # If store doesn't exist, skip this folder
                continue
        
        return Response({
            'ok': True,
            'message': f'Migrated {migrated_count} folders to use store names',
            'migrated_count': migrated_count,
        })
    except Exception as e:
        return Response(
            {'error': f'Migration failed: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# ==================== DOCUMENT FOLDER VIEWSET ====================

class DocumentFolderViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing document folders.
    Implements role-based access control for folder operations.
    """
    queryset = DocumentFolder.objects.all()
    serializer_class = DocumentFolderSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Filter folders by store. Frontend handles per-role display."""
        store_code = self.request.query_params.get('store_code')

        if store_code:
            return DocumentFolder.objects.filter(store_code=store_code)
        return DocumentFolder.objects.all()
    
    def list(self, request, *args, **kwargs):
        """List folders with permission filtering."""
        store_code = request.query_params.get('store_code')
        folder_type = request.query_params.get('folder_type')
        parent_id = request.query_params.get('parent_id')
        
        queryset = self.get_queryset()
        
        if folder_type:
            queryset = queryset.filter(folder_type=folder_type)
        
        if parent_id:
            try:
                queryset = queryset.filter(parent_folder_id=int(parent_id))
            except (ValueError, TypeError):
                pass
        
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)
    
    def create(self, request, *args, **kwargs):
        """Create a new folder with validation."""
        store_code = request.data.get('store_code')
        folder_type = request.data.get('folder_type')
        folder_name = request.data.get('folder_name')
        parent_id = request.data.get('parent_folder')
        
        # Validate store_code is provided
        if not store_code:
            return Response(
                {'error': 'store_code is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Validate folder doesn't already exist
        existing = DocumentFolder.objects.filter(
            store_code=store_code,
            folder_name=folder_name,
            parent_folder_id=parent_id
        ).exists()
        
        if existing:
            return Response(
                {'error': 'Folder with this name already exists at this location'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Set folder path
        if parent_id:
            try:
                parent = DocumentFolder.objects.get(id=int(parent_id))
                folder_path = f"{parent.folder_path}/{folder_name}"
            except DocumentFolder.DoesNotExist:
                return Response(
                    {'error': 'Parent folder not found'},
                    status=status.HTTP_404_NOT_FOUND
                )
        else:
            folder_path = f"stores/{store_code}/{folder_name}"
        
        # Create the folder
        serializer = self.get_serializer(data=request.data)
        serializer.validated_data['folder_path'] = folder_path
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    
    def retrieve(self, request, *args, **kwargs):
        """Retrieve a specific folder with its documents and permissions."""
        folder = self.get_object()
        
        # Check user has permission to view this folder
        if not check_folder_permission(request.user, folder, 'view'):
            return Response(
                {'error': 'You do not have permission to view this folder'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = self.get_serializer(folder)
        return Response(serializer.data)
    
    def destroy(self, request, *args, **kwargs):
        """Delete a folder only if it's empty."""
        folder = self.get_object()
        
        # Check user has edit permission
        if not check_folder_permission(request.user, folder, 'edit'):
            return Response(
                {'error': 'You do not have permission to delete this folder'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Check if folder is empty
        has_documents = Document.objects.filter(folder=folder).exists()
        has_subfolders = DocumentFolder.objects.filter(parent_folder=folder).exists()
        
        if has_documents or has_subfolders:
            return Response(
                {'error': 'Cannot delete folder that contains documents or subfolders'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        return super().destroy(request, *args, **kwargs)


# ==================== FOLDER PERMISSION VIEWSET ====================

class FolderPermissionViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing folder-level permissions.
    Admin-only operations to assign roles to folders.
    """
    queryset = FolderPermission.objects.all()
    serializer_class = FolderPermissionSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Get permissions for a specific folder or all."""
        folder_id = self.request.query_params.get('folder_id')
        
        if folder_id:
            return FolderPermission.objects.filter(folder_id=int(folder_id))
        
        return FolderPermission.objects.all()
    
    def _is_admin(self, user):
        return user.is_staff or user.is_superuser or getattr(user, 'user_type', None) == 'admin'

    def create(self, request, *args, **kwargs):
        """Create a new permission - admin users only."""
        if not self._is_admin(request.user):
            return Response(
                {'error': 'Only administrators can manage permissions'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    
    def update(self, request, *args, **kwargs):
        """Update a permission - admin users only."""
        if not self._is_admin(request.user):
            return Response(
                {'error': 'Only administrators can manage permissions'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        return super().update(request, *args, **kwargs)
    
    def destroy(self, request, *args, **kwargs):
        """Delete a permission - admin users only."""
        if not self._is_admin(request.user):
            return Response(
                {'error': 'Only administrators can manage permissions'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        return super().destroy(request, *args, **kwargs)
    
    @action(detail=False, methods=['get'])
    def check_permission(self, request):
        """
        Check if user has permission on a folder.
        Query params: folder_id, permission (view/edit/admin)
        """
        folder_id = request.query_params.get('folder_id')
        permission = request.query_params.get('permission', 'view')
        
        if not folder_id:
            return Response(
                {'error': 'folder_id is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            folder = DocumentFolder.objects.get(id=int(folder_id))
        except DocumentFolder.DoesNotExist:
            return Response(
                {'error': 'Folder not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        has_permission = check_folder_permission(
            request.user,
            folder,
            permission
        )
        
        return Response({
            'folder_id': folder_id,
            'user': request.user.username,
            'permission': permission,
            'has_permission': has_permission
        })


# ==================== SITE ASSIGNMENT ENDPOINTS ====================

class SiteAssignmentViewSet(viewsets.ModelViewSet):
    queryset = SiteAssignment.objects.all()
    serializer_class = SiteAssignmentSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        queryset = SiteAssignment.objects.all()
        status_filter = self.request.query_params.get('status')
        assigned_to = self.request.query_params.get('assigned_to')
        
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        if assigned_to:
            queryset = queryset.filter(assigned_to__email=assigned_to)
        
        return queryset

    def perform_create(self, serializer):
        """
        On assignment creation, attempt to resolve assigned_to_name to a real user FK.
        This ensures my_assignments always finds the record reliably via user ID.
        """
        from django.db.models import Q
        assigned_to_name = self.request.data.get('assigned_to_name', '').strip()
        resolved_user = None
        if assigned_to_name:
            # Try to resolve name → user: match full name, first name, last name, or email
            resolved_user = CustomUser.objects.filter(
                Q(email__iexact=assigned_to_name) |
                Q(first_name__iexact=assigned_to_name) |
                Q(last_name__iexact=assigned_to_name)
            ).first()
            if not resolved_user:
                # Try full name "First Last"
                parts = assigned_to_name.split()
                if len(parts) >= 2:
                    resolved_user = CustomUser.objects.filter(
                        first_name__iexact=parts[0],
                        last_name__iexact=parts[-1]
                    ).first()
        serializer.save(assigned_to=resolved_user, assigned_to_name=assigned_to_name)

    def perform_update(self, serializer):
        """
        On assignment update, re-resolve assigned_to_name to user FK if provided.
        """
        from django.db.models import Q
        assigned_to_name = self.request.data.get('assigned_to_name', None)
        if assigned_to_name is not None:
            assigned_to_name = assigned_to_name.strip()
            resolved_user = None
            if assigned_to_name:
                resolved_user = CustomUser.objects.filter(
                    Q(email__iexact=assigned_to_name) |
                    Q(first_name__iexact=assigned_to_name) |
                    Q(last_name__iexact=assigned_to_name)
                ).first()
                if not resolved_user:
                    parts = assigned_to_name.split()
                    if len(parts) >= 2:
                        resolved_user = CustomUser.objects.filter(
                            first_name__iexact=parts[0],
                            last_name__iexact=parts[-1]
                        ).first()
            serializer.save(assigned_to=resolved_user, assigned_to_name=assigned_to_name)
        else:
            serializer.save()

    def update_config_status(self, request, pk=None):
        """
        Update the config_status of a site assignment.
        Only admin, operations, project_manager, and assigned engineer can update.
        """
        from rest_framework.response import Response
        from rest_framework import status as http_status
        
        site_assignment = self.get_object()
        user = request.user
        
        # Check authorization
        allowed_roles = ['admin', 'operations', 'project_manager']
        is_assigned_engineer = site_assignment.config_assigned_to_id == user.id
        
        if user.user_type not in allowed_roles and not is_assigned_engineer:
            return Response(
                {'error': 'You do not have permission to update this status'},
                status=http_status.HTTP_403_FORBIDDEN
            )
        
        new_status = request.data.get('config_status')
        valid_statuses = ['Not Started', 'In Progress', 'Completed', 'Live']
        
        if new_status not in valid_statuses:
            return Response(
                {'error': f'Invalid status. Must be one of: {", ".join(valid_statuses)}'},
                status=http_status.HTTP_400_BAD_REQUEST
            )
        
        site_assignment.config_status = new_status
        site_assignment.save(update_fields=['config_status', 'updated_at'])
        
        serializer = self.get_serializer(site_assignment)
        return Response(serializer.data, status=http_status.HTTP_200_OK)


# ==================== DEVICE DELIVERY ENDPOINTS ====================

class DeviceDeliveryViewSet(viewsets.ModelViewSet):
    queryset = DeviceDelivery.objects.all()
    serializer_class = DeviceDeliverySerializer
    permission_classes = [IsAuthenticated]


# ==================== DELIVERY TRACKING ENDPOINTS ====================

class DeliveryTrackingViewSet(viewsets.ModelViewSet):
    queryset = DeliveryTracking.objects.all()
    serializer_class = DeliveryTrackingSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        queryset = DeliveryTracking.objects.all()
        status_filter = self.request.query_params.get('status')
        
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        return queryset
    
    @staticmethod
    def bulk_create_endpoint(request):
        """Handle bulk create"""
        if request.method == 'POST':
            data = request.data if isinstance(request.data, list) else [request.data]
            serializer = DeliveryTrackingSerializer(data=data, many=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @staticmethod
    def bulk_delete_endpoint(request):
        """Handle bulk delete"""
        if request.method == 'POST':
            ids = request.data.get('ids', [])
            DeliveryTracking.objects.filter(id__in=ids).delete()
            return Response({'success': True})


# ==================== FEATURE FLAGS ENDPOINTS ====================

class FeatureFlagViewSet(viewsets.ModelViewSet):
    queryset = FeatureFlag.objects.all()
    serializer_class = FeatureFlagSerializer
    permission_classes = [IsAuthenticated]


class UserFeatureFlagViewSet(viewsets.ModelViewSet):
    queryset = UserFeatureFlag.objects.all()
    serializer_class = UserFeatureFlagSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        user_id = self.request.query_params.get('user_id')
        if user_id:
            return UserFeatureFlag.objects.filter(user_id=user_id)
        return UserFeatureFlag.objects.all()


# ==================== FORTIMANAGER ENDPOINTS ====================

class FortiManagerConfigViewSet(viewsets.ModelViewSet):
    queryset = FortiManagerConfig.objects.all()
    serializer_class = FortiManagerConfigSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        owner = self.request.query_params.get('owner')
        if owner:
            return FortiManagerConfig.objects.filter(owner=owner)
        return FortiManagerConfig.objects.all()


class FortiManagerSnapshotViewSet(viewsets.ModelViewSet):
    queryset = FortiManagerSnapshot.objects.all()
    serializer_class = FortiManagerSnapshotSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        owner = self.request.query_params.get('owner')
        if owner:
            return FortiManagerSnapshot.objects.filter(owner=owner).order_by('-fetched_at')
        return FortiManagerSnapshot.objects.all().order_by('-fetched_at')


class FortiManagerSiteViewSet(viewsets.ModelViewSet):
    queryset = FortiManagerSite.objects.all()
    serializer_class = FortiManagerSiteSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        snapshot_id = self.request.query_params.get('snapshot_id')
        if snapshot_id:
            return FortiManagerSite.objects.filter(snapshot_id=snapshot_id)
        return FortiManagerSite.objects.all()


class FortiManagerInterfaceViewSet(viewsets.ModelViewSet):
    queryset = FortiManagerInterface.objects.all()
    serializer_class = FortiManagerInterfaceSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        site_id = self.request.query_params.get('site_id')
        if site_id:
            return FortiManagerInterface.objects.filter(site_id=site_id)
        return FortiManagerInterface.objects.all()
    
    @staticmethod
    def bulk_create_endpoint(request):
        """Handle bulk create"""
        if request.method == 'POST':
            data = request.data if isinstance(request.data, list) else [request.data]
            serializer = FortiManagerInterfaceSerializer(data=data, many=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class FortiManagerRouteViewSet(viewsets.ModelViewSet):
    queryset = FortiManagerRoute.objects.all()
    serializer_class = FortiManagerRouteSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        site_id = self.request.query_params.get('site_id')
        if site_id:
            return FortiManagerRoute.objects.filter(site_id=site_id)
        return FortiManagerRoute.objects.all()
    
    @staticmethod
    def bulk_create_endpoint(request):
        """Handle bulk create"""
        if request.method == 'POST':
            data = request.data if isinstance(request.data, list) else [request.data]
            serializer = FortiManagerRouteSerializer(data=data, many=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ==================== ISP MANAGEMENT VIEWSETS ====================

class ISPProviderViewSet(viewsets.ModelViewSet):
    queryset = ISPProvider.objects.all()
    serializer_class = ISPProviderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = ISPProvider.objects.all()
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)
        search = self.request.query_params.get('search')
        if search:
            qs = qs.filter(provider_name__icontains=search)
        return qs


class ISPConnectionViewSet(viewsets.ModelViewSet):
    queryset = ISPConnection.objects.all()
    serializer_class = ISPConnectionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = ISPConnection.objects.all()
        store_code = self.request.query_params.get('store_code')
        if store_code:
            qs = qs.filter(store_code=store_code)
        isp_id = self.request.query_params.get('isp_id')
        if isp_id:
            qs = qs.filter(isp_id=isp_id)
        return qs


class ISPTaskViewSet(viewsets.ModelViewSet):
    queryset = ISPTask.objects.all()
    serializer_class = ISPTaskSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = ISPTask.objects.all()
        store_code = self.request.query_params.get('store_code')
        if store_code:
            qs = qs.filter(store_code=store_code)
        task_status = self.request.query_params.get('status')
        if task_status:
            qs = qs.filter(status=task_status)
        return qs


class StoreISPDetailViewSet(viewsets.ModelViewSet):
    queryset = StoreISPDetail.objects.all()
    serializer_class = StoreISPDetailSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = StoreISPDetail.objects.all()
        store_code = self.request.query_params.get('store_code')
        if store_code:
            qs = qs.filter(store_code=store_code)
        return qs


class VendorViewSet(viewsets.ModelViewSet):
    """ViewSet for managing vendors"""
    queryset = Vendor.objects.all()
    serializer_class = VendorSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Vendor.objects.all()
        status = self.request.query_params.get('status')
        if status:
            qs = qs.filter(status=status)
        city = self.request.query_params.get('city')
        if city:
            qs = qs.filter(city=city)
        return qs


class VendorTaskViewSet(viewsets.ModelViewSet):
    """ViewSet for managing vendor tasks"""
    queryset = VendorTask.objects.all()
    serializer_class = VendorTaskSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = VendorTask.objects.all()
        vendor_id = self.request.query_params.get('vendor_id')
        if vendor_id:
            qs = qs.filter(vendor_id=vendor_id)
        status = self.request.query_params.get('status')
        if status:
            qs = qs.filter(status=status)
        store_code = self.request.query_params.get('store_code')
        if store_code:
            qs = qs.filter(store_code=store_code)
        return qs


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_assignments(request):
    """Return site assignments.
    - If user is admin: return ALL assignments
    - Otherwise: return only assignments assigned to the current user
    """
    from django.db.models import Q

    user = request.user
    
    # Admin sees all assignments
    if user.user_type == 'admin':
        assignments = SiteAssignment.objects.all().order_by('deadline_at')
    else:
        # Non-admin users see only their own assignments
        user_full_name = f"{user.first_name} {user.last_name}".strip()
        user_email = user.email.strip()

        assignments = SiteAssignment.objects.filter(
            Q(assigned_to=user) |                                    # FK match (primary)
            Q(assigned_to_name__iexact=user_full_name) |            # Exact full name
            Q(assigned_to_name__iexact=user_email)                  # Exact email
        ).distinct().order_by('deadline_at')

    serializer = SiteAssignmentSerializer(assignments, many=True)
    return Response(serializer.data)


# ==================== SUBSCRIPTION & BILLING ENDPOINTS ====================

@api_view(['GET'])
@authentication_classes([BearerTokenAuthentication])
@permission_classes([IsAuthenticated])
def subscription_billing_data(request):
    """
    Get subscription billing data combining:
    - Store information from SiteAssignment
    - ISP vendor status and billing data
    - Passive vendor status and billing data
    Finance team can view all costs and process payments
    """
    try:
        # Check authorization - should be finance role, but allow admin and operations
        allowed_roles = ['admin', 'operations', 'finance']
        if request.user.user_type not in allowed_roles:
            return Response(
                {'error': 'Only Finance, Operations, and Admin users can access billing data'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Fetch all site assignments (stores)
        site_assignments = SiteAssignment.objects.all().values(
            'id', 'store_code', 'store', 'city', 'aps_needed', 'floors', 
            'status', 'created_at', 'updated_at'
        )
        
        # Pre-fetch Store objects by store_code for name lookup fallback
        stores_map = {s.store_code: s.store for s in Store.objects.all()}
        
        # Pre-fetch ISP vendor uploads and pics keyed by store_code
        isp_uploads = {u.store_code: u for u in ISPVendorUpload.objects.all()}
        isp_pics_qs = ISPVendorPic.objects.all().values(
            'id', 'store_code', 'isp_line', 'category', 'file_name', 'file_url', 'uploaded_at'
        )
        isp_pics_by_store: dict = {}
        for pic in isp_pics_qs:
            isp_pics_by_store.setdefault(pic['store_code'], []).append(pic)

        # Pre-fetch ISP billing data keyed by store_code
        isp_billings = {b.store_code: b for b in ISPBilling.objects.all()}
        isp_billing_files_qs = ISPBillingFile.objects.all().values(
            'id', 'store_code', 'file_name', 'file_url', 'uploaded_at'
        )
        isp_billing_files_by_store: dict = {}
        for f in isp_billing_files_qs:
            isp_billing_files_by_store.setdefault(f['store_code'], []).append(f)

        # Pre-fetch passive vendor completions keyed by store_code
        pv_completions = {c.store_code: c for c in PassiveVendorCompletion.objects.all()}
        pv_files_qs = PassiveVendorCompletionFile.objects.all().values(
            'id', 'completion__store_code', 'file_name', 'file_url', 'file_type', 'file_category'
        )
        pv_files_by_store: dict = {}
        for f in pv_files_qs:
            pv_files_by_store.setdefault(f['completion__store_code'], []).append(f)

        subscriptions = []
        for site in site_assignments:
            sc = site['store_code']
            isp_upload = isp_uploads.get(sc)
            store_isp_pics = isp_pics_by_store.get(sc, [])
            isp_billing = isp_billings.get(sc)
            store_isp_billing_files = isp_billing_files_by_store.get(sc, [])
            pv_completion = pv_completions.get(sc)
            store_pv_files = pv_files_by_store.get(sc, [])

            # Build pics list (all ISP pics for the store)
            pics = [
                {'id': p['id'], 'name': p['file_name'], 'url': p['file_url'],
                 'line': p['isp_line'], 'category': p['category']}
                for p in store_isp_pics
            ]

            # ISP vendor section
            isp_data = {
                'status': 'not_started',
                'completed': False,
                'billingAmount': 0,
                'materialCost': 0,
                'paymentStatus': 'pending',
                'files': pics,
                'billingFiles': [
                    {'id': f['id'], 'name': f['file_name'], 'url': f['file_url']}
                    for f in store_isp_billing_files
                ],
                'billingNotes': '',
                'billingCompleted': False,
            }
            if isp_upload:
                isp_data.update({
                    'status': 'completed' if (isp_upload.isp1_provider or isp_upload.isp2_provider) else 'not_started',
                    'completed': bool(isp_upload.isp1_provider or isp_upload.isp2_provider),
                    'billingAmount': float(isp_upload.isp1_cost or 0) + float(isp_upload.isp2_cost or 0),
                    'materialCost': float(isp_upload.isp1_one_time_cost or 0) + float(isp_upload.isp2_one_time_cost or 0),
                    'isp1': {
                        'provider': isp_upload.isp1_provider,
                        'circuitId': isp_upload.isp1_circuit_id,
                        'bandwidth': isp_upload.isp1_bandwidth,
                        'status': isp_upload.isp1_status,
                        'commissionDate': isp_upload.isp1_commission_date,
                        'billingCycle': isp_upload.isp1_billing_cycle,
                        'cost': float(isp_upload.isp1_cost or 0),
                        'oneTimeCost': float(isp_upload.isp1_one_time_cost or 0),
                    },
                    'isp2': {
                        'provider': isp_upload.isp2_provider,
                        'circuitId': isp_upload.isp2_circuit_id,
                        'bandwidth': isp_upload.isp2_bandwidth,
                        'status': isp_upload.isp2_status,
                        'commissionDate': isp_upload.isp2_commission_date,
                        'billingCycle': isp_upload.isp2_billing_cycle,
                        'cost': float(isp_upload.isp2_cost or 0),
                        'oneTimeCost': float(isp_upload.isp2_one_time_cost or 0),
                    },
                })

            if isp_billing:
                isp_data.update({
                    'billingNotes': isp_billing.notes or '',
                    'billingCompleted': isp_billing.status in ('completed', 'verified'),
                    'billingFiles': [
                        {'id': f['id'], 'name': f['file_name'], 'url': f['file_url']}
                        for f in store_isp_billing_files
                    ],
                })

            # Passive vendor section
            pv_data = {
                'status': 'not_started',
                'completed': False,
                'billingAmount': 0,
                'materialCost': 0,
                'paymentStatus': 'pending',
                'files': [{'id': f['id'], 'name': f['file_name'], 'url': f['file_url'],
                            'type': f['file_type'], 'category': f['file_category']}
                           for f in store_pv_files],
            }
            if pv_completion:
                pv_data.update({
                    'status': pv_completion.status,
                    'completed': pv_completion.status in ('completed', 'verified'),
                    'billingAmount': 0,
                    'materialCost': float(pv_completion.material_costs or 0),
                    'vendorName': pv_completion.vendor_name,
                    'apCount': pv_completion.ap_count,
                    'remarks': pv_completion.remarks,
                })

            # Build base subscription record
            subscription = {
                'id': site['id'],
                'storeCode': sc,
                'storeName': site['store'] or stores_map.get(sc, ''),
                'city': site['city'],
                'apCount': site['aps_needed'] or 0,
                'additionalAp': 0,
                'liveDate': site['created_at'].isoformat() if site['created_at'] else None,
                'pics': pics,
                'ispVendor': isp_data,
                'passiveVendor': pv_data,
            }
            subscriptions.append(subscription)
        
        return Response({
            'success': True,
            'count': len(subscriptions),
            'subscriptions': subscriptions
        })
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return Response(
            {'error': f'Failed to fetch subscription billing data: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@authentication_classes([BearerTokenAuthentication])
@permission_classes([IsAuthenticated])
def process_payment(request):
    """
    Process payment for ISP or Passive vendor billing
    Only finance users can process payments
    """
    try:
        # Check authorization - finance only
        if request.user.user_type != 'finance' and request.user.user_type != 'admin':
            return Response(
                {'error': 'Only Finance and Admin users can process payments'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        subscription_id = request.data.get('subscription_id')
        vendor_type = request.data.get('vendor_type')  # 'isp' or 'passive'
        amount = request.data.get('amount')
        
        if not subscription_id or not vendor_type or not amount:
            return Response(
                {'error': 'subscription_id, vendor_type, and amount are required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if vendor_type not in ['isp', 'passive']:
            return Response(
                {'error': 'vendor_type must be "isp" or "passive"'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Here you would typically update payment status in your database
        # For now, return success confirmation
        return Response({
            'success': True,
            'message': f'Payment of ₹{amount} processed successfully for {vendor_type} vendor',
            'subscription_id': subscription_id,
            'vendor_type': vendor_type,
            'amount': amount,
            'timestamp': timezone.now().isoformat(),
            'processed_by': request.user.email
        })
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return Response(
            {'error': f'Failed to process payment: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# ==================== PASSIVE VENDOR COMPLETION VIEWSETS ====================

class PassiveVendorCompletionViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing Passive Vendor completion records.
    Each record tracks the completion status of passive vendor work for a store,
    including uploaded files and approval status.
    """
    queryset = PassiveVendorCompletion.objects.all()
    serializer_class = PassiveVendorCompletionSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Filter completions by store_code or return all for admin."""
        queryset = PassiveVendorCompletion.objects.all()
        
        # Filter by store_code if provided
        store_code = self.request.query_params.get('store_code')
        if store_code:
            queryset = queryset.filter(store_code=store_code)
        
        # Non-admin users can only see their own store's completions
        if self.request.user.user_type not in ['admin', 'finance', 'operations']:
            store_code = self.request.query_params.get('store_code')
            if not store_code:
                queryset = queryset.none()
        
        return queryset.order_by('-completed_at')
    
    def create(self, request, *args, **kwargs):
        """
        Create a new Passive Vendor completion record.
        Expects: {
            'store_code': 'STR001',
            'store_name': 'Store Name',
            'vendor_name': 'Vendor Name',
            'ap_count': 10,
            'remarks': 'Completion notes',
            'material_costs': 5000.00
        }
        """
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # Set completed_by to current user
        serializer.validated_data['completed_by'] = request.user
        serializer.validated_data['completed_at'] = timezone.now()
        serializer.validated_data['status'] = 'completed'
        
        self.perform_create(serializer)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    
    def perform_create(self, serializer):
        serializer.save(completed_by=self.request.user)
    
    @action(detail=True, methods=['post'])
    def verify(self, request, pk=None):
        """
        Verify a completion record.
        Only admin and finance users can verify.
        """
        if request.user.user_type not in ['admin', 'finance']:
            return Response(
                {'error': 'Only admin and finance users can verify completions'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        completion = self.get_object()
        completion.status = 'verified'
        completion.save()
        
        serializer = self.get_serializer(completion)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def files(self, request, pk=None):
        """Get all files associated with this completion."""
        completion = self.get_object()
        files = completion.files.all()
        serializer = PassiveVendorCompletionFileSerializer(files, many=True)
        return Response(serializer.data)


class PassiveVendorCompletionFileViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing individual files uploaded as part of
    Passive Vendor completion (supporting evidence, certificates, test reports, etc.)
    """
    queryset = PassiveVendorCompletionFile.objects.all()
    serializer_class = PassiveVendorCompletionFileSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Filter files by completion_id if provided."""
        queryset = PassiveVendorCompletionFile.objects.all()
        
        completion_id = self.request.query_params.get('completion_id')
        if completion_id:
            queryset = queryset.filter(completion_id=int(completion_id))
        
        return queryset.order_by('-uploaded_at')
    
    def create(self, request, *args, **kwargs):
        """
        Create a new file record for a completion.
        Supports both single file POST and multipart form data.
        """
        file_obj = request.FILES.get('file')
        completion_id = request.POST.get('completion_id') or request.data.get('completion_id')
        file_type = request.POST.get('file_type', 'supporting_evidence') or request.data.get('file_type', 'supporting_evidence')
        file_category = request.POST.get('file_category', '') or request.data.get('file_category', '')
        
        if not file_obj:
            return Response(
                {'error': 'No file provided'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if not completion_id:
            return Response(
                {'error': 'completion_id is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            completion = PassiveVendorCompletion.objects.get(id=int(completion_id))
        except PassiveVendorCompletion.DoesNotExist:
            return Response(
                {'error': 'Completion record not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Save file to storage
        store_code = completion.store_code
        save_path = f'passive-vendor-completions/{store_code}/{int(completion_id)}/{file_obj.name}'
        saved_path = default_storage.save(save_path, file_obj)
        file_url = f'/media/{saved_path}'
        
        # Create file record
        file_record = PassiveVendorCompletionFile.objects.create(
            completion=completion,
            file_name=file_obj.name,
            file_path=saved_path,
            file_url=file_url,
            file_type=file_type,
            file_category=file_category,
            file_size=file_obj.size,
            uploaded_at=timezone.now()
        )
        
        serializer = self.get_serializer(file_record)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    
    def destroy(self, request, *args, **kwargs):
        """Delete a file record and remove from storage."""
        file_record = self.get_object()
        
        # Delete from storage
        try:
            if file_record.file_path:
                default_storage.delete(file_record.file_path)
        except Exception as e:
            print(f"Warning: Could not delete file from storage: {str(e)}")
        
        # Delete record
        file_record.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ==================== ISP VENDOR UPLOAD VIEWSETS ====================

class ISPVendorUploadViewSet(viewsets.ModelViewSet):
    """
    ViewSet for ISP vendor text data (line details, costs) per store.
    Upserts by store_code: POST creates or updates the single record for a store.
    """
    queryset = ISPVendorUpload.objects.all()
    serializer_class = ISPVendorUploadSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = ISPVendorUpload.objects.all()
        store_code = self.request.query_params.get('store_code')
        if store_code:
            qs = qs.filter(store_code=store_code)
        return qs

    def create(self, request, *args, **kwargs):
        """Upsert: create or update the single record for this store_code."""
        store_code = request.data.get('store_code')
        if not store_code:
            return Response({'error': 'store_code is required'}, status=status.HTTP_400_BAD_REQUEST)

        # Coerce empty strings for numeric fields to None
        data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)
        for field in ('isp1_cost', 'isp1_one_time_cost', 'isp2_cost', 'isp2_one_time_cost'):
            if data.get(field) == '' or data.get(field) is None:
                data[field] = None

        obj, created = ISPVendorUpload.objects.update_or_create(
            store_code=store_code,
            defaults={
                'isp1_provider':       data.get('isp1_provider', ''),
                'isp1_circuit_id':     data.get('isp1_circuit_id', ''),
                'isp1_bandwidth':      data.get('isp1_bandwidth', ''),
                'isp1_status':         data.get('isp1_status', ''),
                'isp1_commission_date': data.get('isp1_commission_date', ''),
                'isp1_billing_cycle':  data.get('isp1_billing_cycle', ''),
                'isp1_cost':           data.get('isp1_cost'),
                'isp1_one_time_cost':  data.get('isp1_one_time_cost'),
                'isp2_provider':       data.get('isp2_provider', ''),
                'isp2_circuit_id':     data.get('isp2_circuit_id', ''),
                'isp2_bandwidth':      data.get('isp2_bandwidth', ''),
                'isp2_status':         data.get('isp2_status', ''),
                'isp2_commission_date': data.get('isp2_commission_date', ''),
                'isp2_billing_cycle':  data.get('isp2_billing_cycle', ''),
                'isp2_cost':           data.get('isp2_cost'),
                'isp2_one_time_cost':  data.get('isp2_one_time_cost'),
                'saved_by':            request.user,
                'saved_at':            timezone.now(),
            }
        )
        serializer = self.get_serializer(obj)
        status_code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
        return Response(serializer.data, status=status_code)


class ISPVendorPicViewSet(viewsets.ModelViewSet):
    """
    ViewSet for individual ISP vendor pic uploads.
    Accepts multipart/form-data POST with a file field.
    """
    queryset = ISPVendorPic.objects.all()
    serializer_class = ISPVendorPicSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = ISPVendorPic.objects.all()
        store_code = self.request.query_params.get('store_code')
        if store_code:
            qs = qs.filter(store_code=store_code)
        isp_line = self.request.query_params.get('isp_line')
        if isp_line:
            qs = qs.filter(isp_line=isp_line)
        category = self.request.query_params.get('category')
        if category:
            qs = qs.filter(category=category)
        return qs

    def create(self, request, *args, **kwargs):
        """Handle multipart file upload and create a pic record."""
        file_obj = request.FILES.get('file')
        store_code = request.POST.get('store_code') or request.data.get('store_code')
        isp_line = request.POST.get('isp_line', 'site') or request.data.get('isp_line', 'site')
        category = request.POST.get('category', 'misc') or request.data.get('category', 'misc')
        category_text = request.POST.get('category_text', '') or request.data.get('category_text', '')

        if not file_obj:
            return Response({'error': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)
        if not store_code:
            return Response({'error': 'store_code is required'}, status=status.HTTP_400_BAD_REQUEST)

        # Save file to media storage
        save_path = f'isp-vendor-pics/{store_code}/{isp_line}/{category}/{file_obj.name}'
        saved_path = default_storage.save(save_path, file_obj)
        file_url = f'/media/{saved_path}'

        pic = ISPVendorPic.objects.create(
            store_code=store_code,
            isp_line=isp_line,
            category=category,
            category_text=category_text,
            file_name=file_obj.name,
            file_path=saved_path,
            file_url=file_url,
            file_size=file_obj.size,
            uploaded_by=request.user,
            uploaded_at=timezone.now(),
        )
        serializer = self.get_serializer(pic)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def destroy(self, request, *args, **kwargs):
        """Delete pic record and remove file from storage."""
        pic = self.get_object()
        try:
            if pic.file_path:
                default_storage.delete(pic.file_path)
        except Exception as e:
            print(f"Warning: Could not delete ISP pic from storage: {e}")
        pic.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ISPBillingViewSet(viewsets.ModelViewSet):
    """
    ViewSet for ISP billing records per store.
    Upserts by store_code: POST creates or updates the single record for a store.
    """
    queryset = ISPBilling.objects.all()
    serializer_class = ISPBillingSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = ISPBilling.objects.all()
        store_code = self.request.query_params.get('store_code')
        if store_code:
            qs = qs.filter(store_code=store_code)
        return qs

    def create(self, request, *args, **kwargs):
        """Upsert: create or update the single record for this store_code."""
        store_code = request.data.get('store_code')
        if not store_code:
            return Response({'error': 'store_code is required'}, status=status.HTTP_400_BAD_REQUEST)

        obj, created = ISPBilling.objects.update_or_create(
            store_code=store_code,
            defaults={
                'notes': request.data.get('notes', ''),
                'status': request.data.get('status', 'pending'),
                'saved_by': request.user,
                'saved_at': timezone.now(),
            }
        )
        serializer = self.get_serializer(obj)
        status_code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
        return Response(serializer.data, status=status_code)


class ISPBillingFileViewSet(viewsets.ModelViewSet):
    """
    ViewSet for individual ISP billing attachment files.
    Accepts multipart/form-data POST with a file field.
    """
    queryset = ISPBillingFile.objects.all()
    serializer_class = ISPBillingFileSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = ISPBillingFile.objects.all()
        store_code = self.request.query_params.get('store_code')
        if store_code:
            qs = qs.filter(store_code=store_code)
        return qs

    def create(self, request, *args, **kwargs):
        """Handle multipart file upload and create a billing file record."""
        file_obj = request.FILES.get('file')
        store_code = request.POST.get('store_code') or request.data.get('store_code')
        billing_id = request.POST.get('billing_id') or request.data.get('billing_id')

        if not file_obj:
            return Response({'error': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)
        if not store_code:
            return Response({'error': 'store_code is required'}, status=status.HTTP_400_BAD_REQUEST)

        # Get or create billing record if not provided
        if billing_id:
            try:
                billing = ISPBilling.objects.get(id=billing_id)
            except ISPBilling.DoesNotExist:
                return Response({'error': 'ISPBilling not found'}, status=status.HTTP_400_BAD_REQUEST)
        else:
            billing, _ = ISPBilling.objects.get_or_create(store_code=store_code)

        # Save file to media storage
        save_path = f'isp-billing/{store_code}/{file_obj.name}'
        saved_path = default_storage.save(save_path, file_obj)
        file_url = f'/media/{saved_path}'

        billing_file = ISPBillingFile.objects.create(
            store_code=store_code,
            billing=billing,
            file_name=file_obj.name,
            file_path=saved_path,
            file_url=file_url,
            file_size=file_obj.size,
            uploaded_by=request.user,
            uploaded_at=timezone.now(),
        )
        serializer = self.get_serializer(billing_file)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def destroy(self, request, *args, **kwargs):
        """Delete billing file record and remove file from storage."""
        billing_file = self.get_object()
        try:
            if billing_file.file_path:
                default_storage.delete(billing_file.file_path)
        except Exception as e:
            print(f"Warning: Could not delete ISP billing file from storage: {e}")
        billing_file.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdditionalAssetEntryViewSet(viewsets.ModelViewSet):
    """
    ViewSet for additional asset entries per store.
    Supports full CRUD with optional file uploads (certificate + bill).
    """
    queryset = AdditionalAssetEntry.objects.all()
    serializer_class = AdditionalAssetEntrySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = AdditionalAssetEntry.objects.all()
        store_code = self.request.query_params.get('store_code')
        if store_code:
            qs = qs.filter(store_code=store_code)
        device_type = self.request.query_params.get('device_type')
        if device_type:
            qs = qs.filter(device_type=device_type)
        return qs

    def _handle_files(self, request, instance):
        """Save uploaded files and update instance file fields."""
        cert_file = request.FILES.get('certificate_file')
        if cert_file:
            save_path = f'additional-assets/{instance.store_code}/certificates/{cert_file.name}'
            saved = default_storage.save(save_path, cert_file)
            instance.certificate_file_name = cert_file.name
            instance.certificate_file_path = saved
            instance.certificate_file_url = f'/media/{saved}'

        bill_file = request.FILES.get('bill_file')
        if bill_file:
            save_path = f'additional-assets/{instance.store_code}/bills/{bill_file.name}'
            saved = default_storage.save(save_path, bill_file)
            instance.bill_file_name = bill_file.name
            instance.bill_file_path = saved
            instance.bill_file_url = f'/media/{saved}'

        if cert_file or bill_file:
            instance.save()

    def perform_create(self, serializer):
        instance = serializer.save(created_by=self.request.user)
        self._handle_files(self.request, instance)

    def partial_update(self, request, *args, **kwargs):
        kwargs['partial'] = True
        response = super().update(request, *args, **kwargs)
        # Handle file uploads after text fields saved
        instance = self.get_object()
        self._handle_files(request, instance)
        return self.retrieve(request, *args, **kwargs)