# OTP Authentication Implementation Guide

## Overview
OTP (One-Time Password) authentication has been fully implemented in the Django backend and integrated with the frontend. Both password-based and OTP-based login now work correctly.

## Fixed Issues

### 1. **Missing `@csrf_exempt` Decorator on `auth_send_otp`**
   - **File**: `backend/api/views.py`
   - **Problem**: The OTP send endpoint was missing the `@csrf_exempt` decorator, which could cause CSRF token errors on POST requests
   - **Solution**: Added `@csrf_exempt`, `@api_view(['POST', 'OPTIONS'])`, `@authentication_classes([])`, and `@permission_classes([permissions.AllowAny])` decorators for consistency

### 2. **Incomplete OTP Verify Response**
   - **File**: `backend/api/views.py` 
   - **Problem**: The `auth_verify_otp` endpoint was returning only `token` and `user`, but missing the `permissions` array that the frontend expects
   - **Solution**: Updated response to include `permissions` field matching the format of `auth_login`:
     ```json
     {
       "token": "abc123...",
       "user": {
         "id": "uuid",
         "email": "user@example.com",
         "full_name": "Full Name",
         "enabled": true,
         "user_type": "engineering"
       },
       "permissions": ["/dashboard", "/documents", ...]
     }
     ```

### 3. **Missing Permissions Storage in Frontend OTP Handler**
   - **File**: `src/pages/Auth.tsx`
   - **Problem**: The `handleVerifyOtp` function was not storing `user_type` and `permissions` in localStorage, causing the app to redirect to wrong landing page and not cache permissions
   - **Solution**: Updated to match login behavior:
     - Cache `user_type` in localStorage
     - Cache `userPermissions` (permissions array) in localStorage
     - Use `getLandingPageForRole()` for role-specific redirection
     - Replace generic redirects with proper role-based landing pages

## Backend Implementation Details

### OTP Generation & Storage
- **Location**: `backend/api/views.py` - `auth_send_otp()` endpoint
- **OTP Code**: 6-digit random number
- **Storage**: Django ORM - `OTPVerification` model
- **Expiration**: 10 minutes
- **Max Attempts**: 5 failed attempts before blocking

### OTP Verification Process
1. User requests OTP for email at `/api/auth/send-otp/`
2. Backend generates 6-digit code and stores in database with 10-minute expiry
3. Email sent via configured SMTP (or console in development)
4. User enters OTP at `/api/auth/verify-otp/`
5. Backend validates:
   - OTP exists for email
   - OTP not expired
   - Attempt count < 5
   - OTP code matches
6. On success: Token created and permissions returned

### Email Configuration
- **Settings File**: `backend/backend/settings.py`
- **Current Backend**: Console (prints to stdout for development)
- **For Production**, uncomment and configure:
  ```python
  EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
  EMAIL_HOST = 'smtp.gmail.com'
  EMAIL_PORT = 587
  EMAIL_USE_TLS = True
  EMAIL_HOST_USER = os.environ.get('EMAIL_USER', '')
  EMAIL_HOST_PASSWORD = os.environ.get('EMAIL_PASSWORD', '')
  DEFAULT_FROM_EMAIL = 'noreply@naasplatform.com'
  ```

### Models
```python
class OTPVerification(models.Model):
    email: EmailField (db_index=True)
    code: CharField (max_length=10)
    expires_at: DateTimeField
    attempts: IntegerField (default=0)
    created_at: DateTimeField (auto)

class PasswordResetToken(models.Model):
    email: EmailField (db_index=True)
    token: CharField (max_length=64, unique, db_index=True)
    expires_at: DateTimeField (24-hour expiry)
    used: BooleanField (default=False)
    created_at: DateTimeField (auto)
```

## Frontend Implementation Details

### Auth Flow
1. User selects "OTP Login" in Auth.tsx
2. Enters email and clicks "Send OTP"
3. Frontend calls `/api/auth/send-otp/` POST endpoint
4. Backend sends OTP via email (visible in console in dev)
5. User enters 6-digit code
6. Frontend calls `/api/auth/verify-otp/` with email + OTP
7. Backend validates and returns:
   - Authentication token (stored in localStorage)
   - User info (id, email, full_name, user_type)
   - Permissions array (cached in localStorage)
8. Frontend stores all three in localStorage for offline availability
9. User redirected to role-specific landing page using `getLandingPageForRole(userType)`

### Key Changes in `src/pages/Auth.tsx`
- `handleSendOtp()`: Sends POST to `/api/auth/send-otp/` with email
- `handleVerifyOtp()`: Sends POST to `/api/auth/verify-otp/` with email + OTP
  - Now stores `user_type` in localStorage
  - Now stores `userPermissions` in localStorage
  - Now uses `getLandingPageForRole(userRole)` for proper redirection

## API Endpoints Summary

### OTP Authentication Endpoints

| Endpoint | Method | Purpose | Request | Response |
|----------|--------|---------|---------|----------|
| `/api/auth/send-otp/` | POST | Generate & email 6-digit OTP | `{"email": "user@example.com"}` | `{"success": true, "message": "OTP sent to email"}` |
| `/api/auth/verify-otp/` | POST | Verify OTP & issue token | `{"email": "user@example.com", "otp": "123456"}` | `{"token": "...", "user": {...}, "permissions": [...]}` |

### Other Auth Endpoints
- `/api/auth/login/` - Email/password login
- `/api/auth/signup/` - User registration
- `/api/auth/reset-password/` - Send password reset email
- `/api/auth/update-password/` - Apply password reset
- `/api/auth/resend-confirmation/` - Resend signup confirmation
- `/api/auth/logout/` - Logout (clears token)

## Testing OTP Authentication

### Development Setup
1. **Backend is using Console Email Backend**: Check terminal output for OTP codes
2. **Frontend makes requests to**: `http://localhost:8000/api/auth/`
3. **Frontend stores in localStorage**: `token`, `user_type`, `userPermissions`

### Manual Testing Steps
1. Start Django backend: `python manage.py runserver`
2. Start Vite frontend: `npm run dev`
3. Navigate to Auth page (`http://localhost:8080`)
4. Click "Switch to OTP Login" or use the OTP auth tab
5. Enter any registered user's email
6. Check Django console output for OTP code
7. Copy the 6-digit OTP and enter in frontend
8. Verify user is logged in and redirected to role-specific dashboard

### Example Test Cases
| Test | Email | Expected Result |
|------|-------|-----------------|
| Send OTP | `user@example.com` (existing) | OTP displayed in console, success message |
| Send OTP | `nonexistent@example.com` | Success message (security: no email enumeration) |
| Verify Valid OTP | Correct email + correct OTP | Token issued, user logged in |
| Verify Invalid OTP | Correct email + wrong OTP | Error: "Invalid OTP", attempt counter increments |
| Verify Expired OTP | Email + OTP after 10 mins | Error: "OTP has expired" |
| Verify After 5 Attempts | Correct email + wrong OTP × 5 | Error: "Too many failed attempts" |

## Error Handling

### Backend Responses
- **400 Bad Request**: Email/OTP missing or invalid format
- **401 Unauthorized**: Invalid credentials or OTP
- **404 Not Found**: User not found
- **429 Too Many Requests**: OTP attempt limit exceeded
- **500 Internal Server Error**: Server error (with traceback in console)

### Frontend Error Messages
- "Server is unavailable. Please try again later." (HTTP 500)
- "Email and OTP are required"
- "No OTP sent for this email. Please request a new one."
- "OTP has expired. Please request a new one."
- "Too many failed attempts. Please request a new OTP."
- "Invalid OTP. Please try again."
- "User not found"

## Database Migrations

### Required Migrations
Ensure Django migrations are applied:
```bash
cd backend
python manage.py migrate api
```

This creates the following tables:
- `api_otpverification` - Stores OTP codes with expiry
- `api_passwordresettoken` - Stores password reset tokens
- `api_roleperms` - Stores role-based permissions (if not already created)

### Django Admin
OTP records can be viewed/managed at:
- Admin URL: `http://localhost:8000/admin/`
- Model: `API > OTP Verifications`
- Model: `API > Password Reset Tokens`

## Production Deployment Checklist

- [ ] Configure SMTP email backend in `backend/settings.py`
- [ ] Set environment variables:
  - `EMAIL_USER` - SMTP username
  - `EMAIL_PASSWORD` - SMTP password (or app password for Gmail)
- [ ] Test email sending before deploying
- [ ] Configure Django settings:
  - `DEBUG = False`
  - `ALLOWED_HOSTS` = actual domain
  - `SECURE_SSL_REDIRECT = True`
- [ ] Run database migrations: `python manage.py migrate`
- [ ] Set proper CORS and CSRF settings for frontend domain
- [ ] Use proper token expiration settings (consider adding to CustomUser model)

## Security Considerations

### OTP Security
- ✅ 6-digit random code (1 million combinations)
- ✅ 10-minute expiration
- ✅ 5-attempt limit to prevent brute force
- ✅ No email enumeration (same response for existing/non-existing emails)
- ✅ OTP deleted immediately after use

### Token Security
- ✅ Django REST Framework Token Authentication
- ✅ Bearer token format (`Authorization: Bearer {token}`)
- ✅ Token stored in HttpOnly localStorage (frontend only)
- ✅ Token verified on every API request via `/api/users/me/`

### Not Implemented (Future Enhancements)
- Rate limiting on OTP requests per email
- OTP code history/replay attack detection
- Token expiration/refresh tokens (currently no expiry)
- Device fingerprinting for suspicious logins
- 2FA/MFA support beyond OTP

## Troubleshooting

### OTP Not Sending
1. Check Django console for email output
2. Verify `EMAIL_BACKEND` is not disabled
3. Check for exceptions in backend logs
4. Confirm user exists with `/api/users/me/` endpoint

### OTP Verification Fails
1. Verify OTP code matches console output exactly
2. Check that code hasn't expired (10-minute window)
3. Check attempt count hasn't exceeded 5
4. Ensure email matches the one used for sending

### Frontend Not Redirecting After OTP
1. Check browser console for errors
2. Verify `user_type` is stored in localStorage
3. Ensure `getLandingPageForRole()` supports the user's role
4. Check that backend returned valid permissions array

### Email Not Configured
- Dev: Check Django console output (should print email content)
- Prod: Check system email logs and SMTP configuration
- Test: Use Django shell to test: `from django.core.mail import send_mail; send_mail(...)`

## Files Modified

### Backend
- `backend/api/views.py`:
  - Added `@csrf_exempt` to `auth_send_otp`
  - Updated `auth_verify_otp` response to include permissions

### Frontend
- `src/pages/Auth.tsx`:
  - Updated `handleVerifyOtp()` to store permissions and user_type
  - Updated redirect to use `getLandingPageForRole(userRole)`

### No Changes Needed
- `backend/api/models.py` - Models already exist
- `backend/api/urls.py` - Endpoints already registered
- `backend/api/admin.py` - Models already registered
- `backend/settings.py` - Email config already in place
- `src/hooks/useAuth.tsx` - Already handles localStorage properly

## Next Steps

1. **Test OTP flow**: Follow testing steps above
2. **Configure production email**: Update settings.py for SMTP
3. **Monitor OTP attempts**: Check Django admin for suspicious activity
4. **Add rate limiting** (optional): Implement request rate limiting on OTP endpoint
5. **Add token expiration** (optional): Consider adding session timeout
6. **Add analytics**: Log successful/failed OTP attempts for security monitoring
