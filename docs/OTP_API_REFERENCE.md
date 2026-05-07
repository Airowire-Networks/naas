# OTP Authentication API Reference

## Endpoints

### 1. Send OTP
Generate and email a 6-digit OTP code

**Request**
```
POST /api/auth/send-otp/
Content-Type: application/json

{
  "email": "user@example.com"
}
```

**Response (200 OK)**
```json
{
  "success": true,
  "message": "OTP sent to email"
}
```

**Console Output (Development)**
```
============================================================
EMAIL NOTIFICATION:
To: user@example.com
Subject: Your NaaS Login Code

Welcome to NaaS Platform!

Your one-time login code is: 123456

This code expires in 10 minutes. Do not share it with anyone.

If you didn't request this, you can safely ignore this email.
============================================================
```

**Error Responses**
```json
// 400: Missing email
{
  "detail": "Email is required"
}

// 404: User doesn't exist (returns 200 for security - no email enumeration)
{
  "success": true,
  "message": "OTP sent to email"
}
```

---

### 2. Verify OTP
Verify the OTP and issue authentication token

**Request**
```
POST /api/auth/verify-otp/
Content-Type: application/json

{
  "email": "user@example.com",
  "otp": "123456"
}
```

**Response (200 OK)**
```json
{
  "token": "a1b2c3d4e5f6789012345678901234567890abcd",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "full_name": "John Doe",
    "enabled": true,
    "user_type": "engineering"
  },
  "permissions": [
    "/dashboard",
    "/documents",
    "/profile",
    "/upload",
    "/engineering/my-heatmaps",
    "/engineering/device-configurations"
  ]
}
```

**Error Responses**
```json
// 400: Missing email or OTP
{
  "detail": "Email and OTP are required"
}

// 400: No OTP sent for email
{
  "detail": "No OTP sent for this email. Please request a new one."
}

// 400: OTP expired (auto-deleted)
{
  "detail": "OTP has expired. Please request a new one."
}

// 429: Too many failed attempts
{
  "detail": "Too many failed attempts. Please request a new OTP."
}

// 401: Invalid OTP code
{
  "detail": "Invalid OTP. Please try again."
}

// 404: User not found
{
  "detail": "User not found"
}
```

---

## Frontend Implementation

### Store Token & Permissions
```javascript
const response = await fetch('/api/auth/verify-otp/', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, otp })
});

const data = await response.json();

// Store authentication data
localStorage.setItem('token', data.token);
localStorage.setItem('user_type', data.user.user_type);
localStorage.setItem('userPermissions', JSON.stringify(data.permissions));

// Redirect to role-specific page
const landingPage = getLandingPageForRole(data.user.user_type);
navigate(landingPage, { replace: true });
```

---

## Backend Implementation

### Generate OTP
```python
def generate_otp(length=6):
    """Generate a random 6-digit OTP"""
    return ''.join(random.choices(string.digits, k=length))

# Example output: "823914"
```

### Store OTP in Database
```python
from api.models import OTPVerification
from django.utils import timezone
from datetime import timedelta

otp_code = generate_otp()
OTPVerification.objects.create(
    email="user@example.com",
    code=otp_code,
    expires_at=timezone.now() + timedelta(minutes=10),
    attempts=0
)
```

### Verify OTP
```python
from api.models import OTPVerification
from django.utils import timezone

# Get most recent non-expired OTP
otp_record = OTPVerification.objects.filter(
    email="user@example.com",
    expires_at__gt=timezone.now()
).latest('created_at')

# Check expiration
if otp_record.expires_at <= timezone.now():
    otp_record.delete()
    raise ValueError("OTP has expired")

# Check attempts
if otp_record.attempts >= 5:
    otp_record.delete()
    raise ValueError("Too many failed attempts")

# Verify code
if otp.strip() != otp_record.code:
    otp_record.attempts += 1
    otp_record.save()
    raise ValueError("Invalid OTP")

# Success - delete and issue token
otp_record.delete()
token, _ = Token.objects.get_or_create(user=user)
return token.key
```

### Send Email
```python
from django.core.mail import send_mail
from django.conf import settings

def send_email(subject, message, recipient_email):
    print(f"\n{'='*60}")
    print(f"EMAIL NOTIFICATION:")
    print(f"To: {recipient_email}")
    print(f"Subject: {subject}")
    print(f"{message}")
    print(f"{'='*60}\n")
    
    try:
        if 'smtp' in settings.EMAIL_BACKEND.lower():
            send_mail(subject, message, settings.DEFAULT_FROM_EMAIL, [recipient_email])
            return True
    except Exception as e:
        print(f"Email send failed: {e}")
    
    return True  # Succeed even if email not sent (for dev)
```

---

## Database Schema

### OTPVerification Table
```sql
CREATE TABLE api_otpverification (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(254) INDEXED NOT NULL,
    code VARCHAR(10) NOT NULL,
    expires_at DATETIME NOT NULL,
    attempts INT DEFAULT 0,
    created_at DATETIME DEFAULT NOW(),
    INDEX idx_email_created (email, -created_at)
);
```

### Key Constraints
- `email` - Indexed for fast lookup, allows duplicates (multiple OTPs per email)
- `code` - 6-10 character string (currently 6 digits)
- `expires_at` - Automatically expires after 10 minutes
- `attempts` - Incremented on each failed verify, capped at 5
- `created_at` - Used to get most recent OTP for an email

---

## Authentication Header

### Using Token in API Requests
```javascript
fetch('/api/users/me/', {
  headers: {
    'Authorization': 'Bearer a1b2c3d4e5f6789012345678901234567890abcd'
  }
})
```

### Backend Token Verification
```python
from api.authentication import BearerTokenAuthentication
from rest_framework.authtoken.models import Token

# Token is extracted from "Authorization: Bearer {token}" header
# Server looks up token in auth_tokens_token table
# If found, user is retrieved and request.user is set
```

---

## Role-Based Permissions

### Available Roles and Permissions

```python
ROLE_PERMISSIONS = {
    'admin': [
        '/dashboard', '/documents', '/profile', '/upload', '/stores', '/inventory',
        '/delivery', '/labelling', '/subscriptions', '/invoices', '/project-manager',
        '/project-manager/dashboard', '/project-manager/load-site',
        '/project-manager/device-configurations', '/engineering/my-heatmaps',
        '/engineering/device-configurations', '/vendors', '/vendors/overview',
        '/vendors/board', '/isp-management', '/network-operations', '/reports',
        '/additional-assets', '/stores/add', '/project-operations/store-onboarding',
        '/fortimanager', '/fortimanager/settings', '/fortimanager/monitoring',
        '/users', '/roles'
    ],
    'operations': [
        '/dashboard', '/documents', '/profile', '/upload', '/stores', '/stores/add',
        '/inventory', '/delivery', '/labelling'
    ],
    'finance': [
        '/dashboard', '/documents', '/profile', '/upload', '/subscriptions', '/invoices'
    ],
    'project_manager': [
        '/dashboard', '/documents', '/profile', '/upload', '/project-manager',
        '/project-manager/dashboard', '/project-manager/load-site',
        '/project-manager/device-configurations', '/engineering/my-heatmaps',
        '/engineering/device-configurations', '/additional-assets', '/stores/add',
        '/project-operations/store-onboarding'
    ],
    'engineering': [
        '/dashboard', '/documents', '/profile', '/upload', '/engineering/my-heatmaps',
        '/engineering/device-configurations'
    ],
    'vendors': [
        '/dashboard', '/documents', '/profile', '/upload', '/vendors',
        '/vendors/overview', '/vendors/board'
    ],
    'isp': [
        '/dashboard', '/documents', '/profile', '/upload', '/isp-management'
    ],
    'network': [
        '/dashboard', '/documents', '/profile', '/upload', '/network-operations'
    ],
    'reports': [
        '/dashboard', '/documents', '/profile', '/upload', '/reports'
    ]
}
```

---

## Common API Patterns

### Check Current User
```
GET /api/users/me/
Authorization: Bearer {token}

Response (200 OK):
{
  "id": "uuid",
  "email": "user@example.com",
  "first_name": "John",
  "last_name": "Doe",
  "full_name": "John Doe",
  "user_type": "engineering",
  "is_active": true,
  "phone": "+1234567890",
  "permissions": ["/dashboard", "/documents", ...]
}
```

### Get User Roles
```
GET /api/user-roles/
Authorization: Bearer {token}

Response (200 OK):
[
  {
    "id": "uuid",
    "name": "engineering",
    "description": "Engineering Team",
    "enabled": true
  }
]
```

---

## Environment Variables

```bash
# Email Configuration
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password  # For Gmail, use 16-char app password

# Django Configuration
SECRET_KEY=your-secret-key-here
DEBUG=False  # Set to True in development
ALLOWED_HOSTS=yourdomain.com

# Database (if not using default SQLite)
DATABASE_URL=postgresql://user:password@localhost/naasdb
```

---

## Testing with cURL

### Send OTP
```bash
curl -X POST http://localhost:8000/api/auth/send-otp/ \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com"}'
```

### Verify OTP
```bash
curl -X POST http://localhost:8000/api/auth/verify-otp/ \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","otp":"123456"}'
```

### Check Current User
```bash
curl http://localhost:8000/api/users/me/ \
  -H "Authorization: Bearer a1b2c3d4e5f6789012345678901234567890abcd"
```

---

## Migration Commands

```bash
# Create migrations for OTP models
python manage.py makemigrations api

# Apply migrations
python manage.py migrate api

# See migration status
python manage.py showmigrations api

# Rollback specific migration (if needed)
python manage.py migrate api 0001  # Rollback to specific migration
```

---

## Performance Optimization

### Indexes
- `OTPVerification.email` - Indexed for fast email lookup
- `OTPVerification.(email, -created_at)` - Composite index for latest OTP lookup
- `PasswordResetToken.email` - Indexed for email lookup
- `PasswordResetToken.token` - Unique index for direct token lookup

### Cached Permissions
Frontend caches permissions in localStorage to avoid repeated API calls:
```javascript
const permissions = JSON.parse(localStorage.getItem('userPermissions') || '[]');
```

### Token Caching
Backend uses Django ORM token caching to avoid database hits:
```python
Token.objects.get_or_create(user=user)
```

---

## Security Headers

For production, add these headers in Django middleware:
```python
SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
```

---

## Rate Limiting (Recommended Future Enhancement)

```python
# Consider adding rate limiting to prevent brute force:
from rest_framework.throttling import UserRateThrottle

class OTPThrottle(UserRateThrottle):
    scope = 'otp'
    THROTTLE_RATES = {
        'otp': '5/hour',  # Max 5 OTP requests per hour
    }
```

Apply to endpoints:
```python
@throttle_classes([OTPThrottle])
@api_view(['POST'])
def auth_send_otp(request):
    ...
```
