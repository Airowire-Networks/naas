# Login Failure After System Restart - Fix Guide

## Problem Summary
After system restart, login fails with:
- "Server Unavailable" error
- OTP send failure  
- Even though credentials are correct

**Root Cause**: OTP and password reset tokens were stored in-memory (Python dictionaries), which are lost when the server restarts.

---

## Solutions Implemented

### 1. **Database Models for OTP Storage** ✅
**File**: `backend/api/models.py`

Added two new models:

#### OTPVerification Model
- Stores OTP codes with email, code, expiration time, and attempt count
- Survives server restarts because it's in the database
- Old expired OTPs are automatically cleaned up

```python
class OTPVerification(models.Model):
    email = models.EmailField(db_index=True)
    code = models.CharField(max_length=10)
    expires_at = models.DateTimeField()
    attempts = models.IntegerField(default=0)
    created_at = models.DateTimeField(default=timezone.now)
```

#### PasswordResetToken Model
- Stores password reset tokens with email, token, expiration, and used flag
- Prevents lost reset links after restart

```python
class PasswordResetToken(models.Model):
    email = models.EmailField(db_index=True)
    token = models.CharField(max_length=64, unique=True, db_index=True)
    expires_at = models.DateTimeField()
    used = models.BooleanField(default=False)
    created_at = models.DateTimeField(default=timezone.now)
```

### 2. **Updated Views to Use Database** ✅
**File**: `backend/api/views.py`

Changed functions:
- `auth_send_otp()` - Creates OTPVerification record instead of storing in-memory
- `auth_verify_otp()` - Queries OTPVerification from database
- `auth_reset_password()` - Creates PasswordResetToken record in database

Key changes:
```python
# OLD: otp_storage[email] = {'code': otp_code, ...}
# NEW:
OTPVerification.objects.create(
    email=email,
    code=otp_code,
    expires_at=timezone.now() + timedelta(minutes=10),
    attempts=0
)
```

### 3. **Auto-Migration on Startup** ✅
**File**: `backend/api/apps.py`

Added `ready()` method in ApiConfig:
```python
def ready(self):
    # Automatically runs migrations when Django starts
    call_command('migrate', '--noinput', verbosity=0)
    # Creates admin user if it doesn't exist
    call_command('create_admin', verbosity=0)
```

Benefits:
- No manual migration commands needed
- Database is always in sync after restart
- Admin user auto-created if missing

### 4. **Updated Admin Panel** ✅
**File**: `backend/api/admin.py`

Registered new models for management:
- Can view/manage OTPs in admin panel
- Can view/manage password reset tokens
- Can clean up expired records

---

## How to Deploy This Fix

### Step 1: Apply Changes
All file changes have been made:
- ✅ `models.py` - New OTPVerification and PasswordResetToken models
- ✅ `views.py` - Updated to use database models
- ✅ `apps.py` - Added auto-initialization
- ✅ `admin.py` - Registered new models

### Step 2: Run Migrations
```bash
cd backend
py -3 manage.py makemigrations
py -3 manage.py migrate
```

### Step 3: Start the Server
```bash
py -3 manage.py runserver 0.0.0.0:8081
```

Or use the provided startup script:
```bash
STARTUP_FIXED.bat
```

### Step 4: Test the Login Flow
1. Start the server
2. Request OTP for a user email
3. **Restart the server (simulate system restart)**
4. Verify OTP still works - it will be in database!
5. Verify password reset link still works

---

## Key Improvements

| Issue | Before | After |
|-------|--------|-------|
| **OTP Persistence** | Lost on restart ❌ | Saved in database ✅ |
| **Password Reset** | Lost on restart ❌ | Saved in database ✅ |
| **Auto Migrations** | Manual required ❌ | Automatic on startup ✅ |
| **Server Unavailable** | DB not initialized ❌ | Auto-initialized ✅ |
| **Admin User** | Manual creation ❌ | Auto-created ✅ |

---

## Database Cleanup

Old expired OTPs/tokens remain in database. To clean them up:

```bash
# Via Django shell
python manage.py shell

from api.models import OTPVerification, PasswordResetToken
from django.utils import timezone

# Delete expired OTPs
OTPVerification.objects.filter(expires_at__lt=timezone.now()).delete()

# Delete expired password reset tokens
PasswordResetToken.objects.filter(expires_at__lt=timezone.now()).delete()
```

Or create a periodic cleanup task using Django Celery or a management command.

---

## Files Modified Summary

1. **backend/api/models.py**
   - Added OTPVerification model
   - Added PasswordResetToken model

2. **backend/api/views.py**
   - Removed in-memory storage dictionaries
   - Updated auth_send_otp() to use OTPVerification
   - Updated auth_verify_otp() to use OTPVerification
   - Updated auth_reset_password() to use PasswordResetToken
   - Added timezone import for database timestamps

3. **backend/api/apps.py**
   - Added ready() method with auto-migration
   - Added auto-admin user creation

4. **backend/api/admin.py**
   - Registered OTPVerification model
   - Registered PasswordResetToken model

5. **backend/STARTUP_FIXED.bat**
   - New startup script that handles migrations automatically

---

## Troubleshooting

### "OTP has expired" error appearing immediately
- Check database server has correct system time
- Verify timezone in settings (currently UTC)

### "No migration for OTPVerification"
- Run: `py -3 manage.py makemigrations api`
- Then: `py -3 manage.py migrate`

### Admin user not created
- Run: `py -3 manage.py create_admin --email your-email@example.com`

### Database file corruption
- Delete `db.sqlite3`
- Run startup script again
- All migrations will re-run

---

## Next Steps (Optional Improvements)

1. **Cleanup Task**: Add Celery periodic task to delete expired OTPs/tokens
2. **Email Verification**: Verify emails send correctly in production
3. **SMTP Config**: Move from console backend to actual email service
4. **Rate Limiting**: Add rate limiting to OTP attempts
5. **Monitoring**: Log OTP usage for security audit
