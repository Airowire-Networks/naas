# Quick OTP Authentication Testing Guide

## What Was Fixed

### Backend Changes (backend/api/views.py)
1. **Added missing decorators to `auth_send_otp` endpoint**:
   - `@csrf_exempt` - Allows POST requests without CSRF token
   - `@api_view(['POST', 'OPTIONS'])` - Defines HTTP methods
   - `@authentication_classes([])` - No auth required
   - `@permission_classes([permissions.AllowAny])` - Public endpoint

2. **Fixed `auth_verify_otp` response format**:
   - Now returns `permissions` array (was missing before)
   - Response includes: `token`, `user` (with id, email, full_name, enabled, user_type), and `permissions`
   - Matches the format returned by `auth_login` endpoint

### Frontend Changes (src/pages/Auth.tsx)
1. **Updated `handleVerifyOtp` function**:
   - Now stores `user_type` in localStorage (for role-based access control)
   - Now stores `userPermissions` in localStorage (for cached permission checks)
   - Now uses `getLandingPageForRole(userRole)` for proper role-based redirection
   - Previously was redirecting to "/" regardless of user role

## How to Test

### Prerequisites
- Backend running: `python manage.py runserver` (in backend directory)
- Frontend running: `npm run dev` (in root directory)
- Database migrated: `python manage.py migrate api`

### Step 1: Navigate to Auth Page
```
http://localhost:8080/auth
```

### Step 2: Switch to OTP Login
- Look for "OTP Login" tab or switch option (depending on UI)
- Enter your email address

### Step 3: Send OTP
- Click "Send OTP" button
- Check Django console output - you should see:
  ```
  ============================================================
  EMAIL NOTIFICATION:
  To: your-email@example.com
  Subject: Your NaaS Login Code
  
  Welcome to NaaS Platform!
  
  Your one-time login code is: 123456
  
  This code expires in 10 minutes. Do not share it with anyone.
  
  If you didn't request this, you can safely ignore this email.
  ============================================================
  ```

### Step 4: Verify OTP
- Copy the 6-digit code from console output (e.g., 123456)
- Enter it in the OTP field in the frontend
- Click "Verify OTP" button

### Step 5: Verify Success
- Should see success message
- Should be redirected to role-specific dashboard:
  - Admin → `/dashboard`
  - Project Manager → `/dashboard`
  - Engineering → `/engineering/my-heatmaps`
  - Vendors → `/dashboard`
  - Finance → `/dashboard`
  - Operations → `/dashboard`
  - ISP → `/dashboard`
  - Network → `/dashboard`
  - Reports → `/dashboard`

### Step 6: Verify localStorage
Open browser DevTools (F12) and check Storage/localStorage:
- `token` - Should contain a long alphanumeric string (32 chars)
- `user_type` - Should contain user's role (e.g., "engineering")
- `userPermissions` - Should contain JSON array of allowed routes:
  ```json
  ["/dashboard", "/documents", "/engineering/my-heatmaps", ...]
  ```

## Test Cases to Validate

| Test Case | Steps | Expected Result |
|-----------|-------|-----------------|
| **Valid OTP** | Send OTP → Enter correct code from console | Success message, redirected to dashboard |
| **Invalid OTP** | Send OTP → Enter wrong code | Error message: "Invalid OTP. Please try again." |
| **Expired OTP** | Send OTP → Wait 11 minutes → Enter code | Error message: "OTP has expired" (database automatically cleans up after 10 min) |
| **Too many attempts** | Send OTP → Enter wrong code 5 times | Error message: "Too many failed attempts" |
| **Missing email** | Leave email blank → Click Send | Validation error: "Email is required" |
| **Missing OTP** | Enter email → Go to verify → Leave OTP blank | Validation error: "Please enter a valid OTP" |
| **Email not registered** | Send OTP for non-existent email | Success message (security: no email enumeration) |
| **Role-based redirection** | Engineer logs in via OTP | Redirects to `/engineering/my-heatmaps` NOT `/` |
| **Permissions cached** | After OTP login, check localStorage | `userPermissions` array exists with user's role permissions |

## Troubleshooting

### Issue: "Server is unavailable"
- **Check**: Is Django backend running? (`python manage.py runserver`)
- **Check**: Is API at `http://localhost:8000/api/auth/`?

### Issue: OTP doesn't appear in console
- **Check**: Django console is visible in the terminal
- **Check**: Scroll up in Django console (might be above other output)
- **Check**: Email backend is not disabled in settings.py

### Issue: OTP works but user lands on wrong page
- **Check**: localStorage has `user_type` set correctly
- **Check**: User's role is supported in `getLandingPageForRole()` (see Roles.tsx)
- **Check**: Frontend was reloaded after code changes

### Issue: "Invalid OTP" even with correct code
- **Check**: Code hasn't expired (10 minute window)
- **Check**: No trailing spaces in OTP entry
- **Check**: Code matches exactly (case-sensitive if alphanumeric used later)

## Production Email Configuration

Currently uses **Console Backend** (prints to stdout). For production:

1. Update `backend/backend/settings.py`:
```python
EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST = 'smtp.gmail.com'
EMAIL_PORT = 587
EMAIL_USE_TLS = True
EMAIL_HOST_USER = os.environ.get('EMAIL_USER')
EMAIL_HOST_PASSWORD = os.environ.get('EMAIL_PASSWORD')  # Use App Password for Gmail
DEFAULT_FROM_EMAIL = 'noreply@naasplatform.com'
```

2. Set environment variables:
```bash
export EMAIL_USER="your-email@gmail.com"
export EMAIL_PASSWORD="your-app-password"
```

3. Test sending:
```python
from django.core.mail import send_mail
send_mail(
    'Test OTP',
    'Your code: 123456',
    'noreply@naasplatform.com',
    ['recipient@example.com']
)
```

## Security Notes

- ✅ OTP is 6 digits (1 million combinations)
- ✅ OTP expires after 10 minutes
- ✅ Limited to 5 attempts before blocking
- ✅ No email enumeration (same response for non-existent emails)
- ✅ Token stored securely in localStorage (with HttpOnly flag when deployed)
- ✅ Permissions cached locally to avoid repeated API calls
- ✅ All authentication happens over HTTPS (in production)

## Files Changed

1. `backend/api/views.py`:
   - Line ~256: Added decorators to `auth_send_otp`
   - Line ~340: Updated `auth_verify_otp` response to include permissions

2. `src/pages/Auth.tsx`:
   - Line ~337: Updated `handleVerifyOtp` to store permissions and use role-based redirect

## Database Cleanup (Admin)

To manually clean up expired OTPs, log into Django admin:
1. Go to `http://localhost:8000/admin/`
2. Navigate to `API > OTP Verifications`
3. Filter by `expires_at < now()` or delete manually

OTPs are automatically deleted after successful verification.
