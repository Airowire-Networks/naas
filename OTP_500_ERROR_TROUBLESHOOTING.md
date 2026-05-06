# OTP 500 Error - Troubleshooting Guide

## The Problem
You're getting a `500 (Internal Server Error)` when sending OTP because environment variables are not set.

## Quick Fix (2 minutes)

### Step 1: Check What's in Django Console
Look at the Django console output for this message:
```
⚠️  WARNING: EMAIL_USER or EMAIL_PASSWORD environment variables not set!
   EMAIL_USER: NOT SET
   EMAIL_PASSWORD: NOT SET
   Email will not be sent. Set these variables to enable SMTP.
```

If you see this, **the issue is clear**: Environment variables are missing.

### Step 2: Set Environment Variables

**On Windows PowerShell** (in the same terminal where you run Django):
```powershell
# Before running `python manage.py runserver`, set these:
$env:EMAIL_USER = "your-email@gmail.com"
$env:EMAIL_PASSWORD = "your-16-char-app-password"

# Verify they're set:
echo $env:EMAIL_USER
echo $env:EMAIL_PASSWORD

# Then start Django:
python manage.py runserver
```

**On Windows Command Prompt**:
```cmd
set EMAIL_USER=your-email@gmail.com
set EMAIL_PASSWORD=your-16-char-app-password

python manage.py runserver
```

**On Mac/Linux**:
```bash
export EMAIL_USER="your-email@gmail.com"
export EMAIL_PASSWORD="your-16-char-app-password"

python manage.py runserver
```

### Step 3: Test Again
1. Restart Django backend in that terminal with environment variables set
2. Try OTP again in browser
3. Check Django console for success message:
   ```
   ✅ Email sent successfully to user@example.com
   ```
4. Check your email inbox for the OTP

## Getting Gmail App Password (If You Don't Have One)

1. Go to: https://myaccount.google.com/apppasswords
2. Select "Mail" and "Windows Computer" (or your device)
3. Click "Generate"
4. Copy the 16-character password (spaces included or not, both work)
5. This is your `EMAIL_PASSWORD`

**Note**: If you don't see "App passwords" option, you need to enable 2-Step Verification first:
- https://myaccount.google.com/security
- Click "2-Step Verification" and set it up

## Detailed Troubleshooting

### Error: "SMTPAuthenticationError"
```
❌ Email send failed: SMTPAuthenticationError: (535, b'5.7.8 Username and Password not accepted...')
```

**Causes**:
- Wrong email address in EMAIL_USER
- Wrong app password in EMAIL_PASSWORD
- Using Gmail password instead of app password (if 2FA enabled)

**Solution**:
- Verify EMAIL_USER is correct Gmail address
- Verify EMAIL_PASSWORD is the 16-char app password (not main password)
- Generate a new app password if unsure

### Error: "SMTPServerDisconnected"
```
❌ Email send failed: SMTPServerDisconnected: Connection unexpectedly closed
```

**Causes**:
- Network/firewall issue
- SMTP server temporarily down
- Corporate firewall blocking SMTP

**Solution**:
- Check internet connection: `ping smtp.gmail.com`
- Try on different network (if on corporate network)
- Try again in 5 minutes (server might be temporary down)

### Error: "Timeout"
```
❌ Email send failed: socket.timeout: _ssl.c:997: The handshake operation timed out
```

**Causes**:
- Network latency
- Firewall blocking SMTP
- ISP throttling

**Solution**:
- Check internet speed
- Disable VPN if using one
- Try with different WiFi/network

### Error: "gaierror: [Errno 11001] getaddrinfo failed"
```
❌ Email send failed: gaierror: [Errno 11001] getaddrinfo failed
```

**Cause**: Can't resolve `smtp.gmail.com` (DNS issue)

**Solution**:
- Check internet connection
- Restart router
- Try different DNS (8.8.8.8)

## Verify SMTP Works (Manual Test)

Open Python shell and test:

```bash
cd backend
python manage.py shell
```

Then run:
```python
from django.core.mail import send_mail
from django.conf import settings

# Test email
send_mail(
    'Test OTP from NaaS',
    'Your code: 123456',
    settings.DEFAULT_FROM_EMAIL,
    ['your-email@gmail.com'],
    fail_silently=False
)
print("Email sent!")
```

**Expected result**: Email arrives in your inbox within seconds, and console prints "Email sent!"

## Using .env File (Alternative to Environment Variables)

If setting environment variables is inconvenient, use a `.env` file:

1. Create file `backend/.env`:
```
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
```

2. Install python-dotenv:
```bash
pip install python-dotenv
```

3. Add to top of `backend/backend/settings.py` (after imports):
```python
import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()
```

4. Restart Django and it will load variables from `.env` file automatically

**Important**: Add `.env` to `.gitignore` so credentials aren't committed:
```
# .gitignore
.env
.env.local
```

## Check Current Configuration

To see what email backend is currently configured:

```bash
python manage.py shell
```

Then:
```python
from django.conf import settings

print(f"Email Backend: {settings.EMAIL_BACKEND}")
print(f"Email Host: {settings.EMAIL_HOST}")
print(f"Email Port: {settings.EMAIL_PORT}")
print(f"Email Use TLS: {settings.EMAIL_USE_TLS}")

import os
print(f"EMAIL_USER env: {os.environ.get('EMAIL_USER', 'NOT SET')}")
print(f"EMAIL_PASSWORD env: {os.environ.get('EMAIL_PASSWORD', 'NOT SET')}")
```

## Understanding the Error

With the updated code, you'll now see more helpful error messages in Django console:

- **⚠️  WARNING**: Environment variable not set
- **❌ Email send failed**: SMTP connection error (with full error message)
- **✅ Email sent successfully**: Email delivered successfully

This makes debugging much easier!

## Rollback to Console Backend (Temporary)

If you need to test OTP without email setup temporarily:

In `backend/backend/settings.py`:
```python
EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'
```

OTP codes will print to console instead of sending emails. Restart Django after changing.

**Note**: Only use for development/testing. Switch back to SMTP for production.

## Production Checklist

Before deploying to production:
- [ ] EMAIL_USER set on server
- [ ] EMAIL_PASSWORD set on server
- [ ] Email sending tested with `send_mail()`
- [ ] Django logs checked for email errors
- [ ] Monitor email delivery rate
- [ ] Set up alert if email sending fails

## Still Getting 500?

If error messages in console don't match above, here are next steps:

1. **Check full error in Django console** - There should be a traceback showing the exact error
2. **Copy the full error message** and search: [error message] + "Django"
3. **Check if user exists** - OTP endpoint requires user email to exist in database
4. **Check database connection** - Run `python manage.py check` to verify Django setup
5. **Check permissions** - Ensure Django user has ability to create OTPVerification records

## Getting Help

When reporting the issue, include:
1. Full error message from Django console
2. Output of `python manage.py check`
3. Whether EMAIL_USER and EMAIL_PASSWORD are set
4. Your email provider (Gmail? Outlook? Other SMTP?)

That will help diagnose faster!
