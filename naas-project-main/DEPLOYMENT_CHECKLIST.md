# Deployment Checklist - Login Restart Fix

## Pre-Deployment Verification

- [ ] All code changes reviewed and tested locally
- [ ] Database backup created (if production)
- [ ] Team notified of upcoming changes
- [ ] Deployment window scheduled

## Deployment Steps

### 1. Code Deployment
- [ ] Pull/merge latest code with model changes
- [ ] Verify files changed:
  - `backend/api/models.py` ✅
  - `backend/api/views.py` ✅
  - `backend/api/apps.py` ✅
  - `backend/api/admin.py` ✅

### 2. Database Migration
```bash
cd backend
py -3 manage.py makemigrations api
py -3 manage.py migrate
```
- [ ] makemigrations completes without errors
- [ ] Migration file created: `migrations/XXXX_add_otpverification_passwordresettoken.py`
- [ ] migrate runs successfully
- [ ] Database tables created:
  - `api_otpverification`
  - `api_passwordresettoken`

### 3. Server Startup
Choose one method:
```bash
# Method A: New Batch Script (Recommended)
STARTUP_FIXED.bat

# Method B: New PowerShell Script
STARTUP_FIXED.ps1

# Method C: Manual
py -3 manage.py runserver 0.0.0.0:8081
```
- [ ] Server starts without errors
- [ ] No database errors in logs
- [ ] Admin user auto-created successfully

### 4. Functionality Verification

#### Test Case 1: OTP Flow
- [ ] Request OTP: `POST /api/auth/send-otp/ {"email": "test@example.com"}`
- [ ] OTP code generated and stored (check in admin panel)
- [ ] Email simulated (appears in console output)
- [ ] Verify OTP: `POST /api/auth/verify-otp/ {"email": "test@example.com", "otp": "123456"}`
- [ ] Login returns token successfully

#### Test Case 2: Restart Persistence (CRITICAL)
- [ ] Send OTP to user
- [ ] Note the OTP code from database/console
- [ ] Kill server (Ctrl+C)
- [ ] Restart server immediately
- [ ] Verify OTP with same code (should succeed!)
- [ ] This proves OTPs persist across restarts ✅

#### Test Case 3: Fresh Database
- [ ] Delete `db.sqlite3`
- [ ] Restart server
- [ ] Migrations auto-run
- [ ] Admin user auto-created
- [ ] No "Server Unavailable" errors
- [ ] Admin panel accessible at `/admin/`

#### Test Case 4: Password Reset
- [ ] Request password reset: `POST /api/auth/reset-password/`
- [ ] Email simulated with reset link
- [ ] Database has PasswordResetToken record
- [ ] Token is valid for 24 hours

### 5. Admin Panel Verification
- [ ] Go to `http://localhost:8081/admin/`
- [ ] Login with `admin@airowire.com` / `Admin@1234`
- [ ] New sections visible:
  - [ ] OTP Verifications
  - [ ] Password Reset Tokens
- [ ] Can view/manage records

### 6. Production Considerations
- [ ] Set `DEBUG = False` in settings.py
- [ ] Configure proper email backend (not console)
- [ ] Set up database backup schedule
- [ ] Monitor database size
- [ ] Set up periodic cleanup of expired records

## Rollback Plan (if needed)

If issues occur:
```bash
# Option 1: Revert code (not recommended due to DB schema)
git revert <commit-hash>

# Option 2: Delete new tables
python manage.py migrate api 0XXX  # Revert to previous migration

# Option 3: Full rollback
1. Restore database backup
2. Revert code
3. Restart server
```

## Post-Deployment Verification

- [ ] Users can login successfully
- [ ] OTP codes work for new logins
- [ ] Password reset tokens work
- [ ] No database errors in logs
- [ ] Admin panel is accessible
- [ ] All migrations recorded in django_migrations table
- [ ] Database file is readable/writable

## Monitoring After Deployment

Daily checks:
- [ ] Server is running
- [ ] No database corruption warnings
- [ ] Admin panel accessible
- [ ] Login/OTP flow working

Weekly checks:
- [ ] Database file size is reasonable (< 100MB)
- [ ] Number of expired OTPVerifications growing
- [ ] Number of expired PasswordResetTokens growing

Cleanup (Monthly):
```bash
python manage.py shell
from api.models import OTPVerification, PasswordResetToken
from django.utils import timezone

# Delete old expired records
OTPVerification.objects.filter(expires_at__lt=timezone.now()).delete()
PasswordResetToken.objects.filter(expires_at__lt=timezone.now()).delete()
```

## Completion Checklist

- [ ] All deployment steps completed
- [ ] All test cases passed
- [ ] Admin panel verification passed
- [ ] Team notified of successful deployment
- [ ] Documentation updated
- [ ] Monitoring alerts configured
- [ ] Backup verified

---

## Quick Reference - New Files

### Startup Scripts
- `backend/STARTUP_FIXED.bat` - Windows batch file
- `backend/STARTUP_FIXED.ps1` - PowerShell script

### Documentation
- `LOGIN_RESTART_FIX.md` - Complete guide
- `RESTART_LOGIN_FIX_COMPLETE.md` - Implementation details
- `DEPLOYMENT_CHECKLIST.md` - This file

### Database Models
```python
# New tables created:
- api_otpverification (OTP codes for login/reset)
- api_passwordresettoken (Password reset tokens)
```

---

## Emergency Contacts

If deployment fails:
1. Check logs: `python manage.py runserver 0.0.0.0:8081 --verbosity=2`
2. Verify migrations: `python manage.py showmigrations api`
3. Check database: `sqlite3 db.sqlite3 ".tables"`

---

**Last Updated**: 2025-04-06
**Status**: Ready for deployment
**Risk Level**: 🟢 Low
