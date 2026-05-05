# SMTP Email Configuration - Setup Guide

## What Changed
Django is now configured to send OTP emails via SMTP instead of printing to console.

**File Updated**: `backend/backend/settings.py`

```python
EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST = 'smtp.gmail.com'
EMAIL_PORT = 587
EMAIL_USE_TLS = True
EMAIL_HOST_USER = os.environ.get('EMAIL_USER', '')
EMAIL_HOST_PASSWORD = os.environ.get('EMAIL_PASSWORD', '')
DEFAULT_FROM_EMAIL = 'noreply@naasplatform.com'
```

## Setup Instructions

### Step 1: Get Gmail App Password (Recommended for Gmail)

If using Gmail with 2FA enabled:

1. Enable 2-Step Verification: https://myaccount.google.com/security
2. Create App Password:
   - Go to: https://myaccount.google.com/apppasswords
   - Select "Mail" and "Windows Computer" (or relevant device)
   - Generate password (16 characters)
   - Copy the generated password

**Note**: If you don't have 2FA enabled, you can use your Gmail password directly, but Google recommends using app passwords for security.

### Step 2: Set Environment Variables

#### On Windows (PowerShell)
```powershell
# Set environment variables for current session
$env:EMAIL_USER = "your-email@gmail.com"
$env:EMAIL_PASSWORD = "your-16-char-app-password"

# Verify they're set
Get-ChildItem Env:EMAIL_*
```

#### On Windows (Command Prompt)
```cmd
set EMAIL_USER=your-email@gmail.com
set EMAIL_PASSWORD=your-16-char-app-password
```

#### On Windows (Persistent - .env file)
Create `.env` file in `backend/` directory:
```
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-16-char-app-password
```

Then install python-dotenv:
```bash
pip install python-dotenv
```

Add to top of `settings.py`:
```python
from dotenv import load_dotenv
load_dotenv()
```

#### On macOS/Linux
```bash
export EMAIL_USER="your-email@gmail.com"
export EMAIL_PASSWORD="your-16-char-app-password"

# Verify
env | grep EMAIL
```

#### On macOS/Linux (Persistent in ~/.bashrc or ~/.zshrc)
```bash
echo 'export EMAIL_USER="your-email@gmail.com"' >> ~/.bashrc
echo 'export EMAIL_PASSWORD="your-16-char-app-password"' >> ~/.bashrc
source ~/.bashrc
```

### Step 3: Test Email Configuration

Start Django shell and test email sending:

```bash
cd backend
python manage.py shell
```

Then in Python shell:
```python
from django.core.mail import send_mail

send_mail(
    'Test Email from NaaS Platform',
    'This is a test OTP email.\n\nYour test code: 123456',
    'noreply@naasplatform.com',
    ['your-test-email@gmail.com'],
    fail_silently=False,
)
print("Email sent successfully!")
```

**Expected Output**: `Email sent successfully!`

**Check**: Look in your inbox at `your-test-email@gmail.com` for the test email

### Step 4: Run Backend with SMTP Email

```bash
cd backend
python manage.py runserver
```

Now when you test OTP:
1. Go to `/auth` page
2. Request OTP
3. Check your email inbox (not console) for the OTP code
4. ✅ OTP email should arrive within seconds

## Troubleshooting

### "SMTPAuthenticationError" or "SMTP_SSL.SSLError"
- **Cause**: Wrong email/password
- **Solution**: Verify EMAIL_USER and EMAIL_PASSWORD are correct
- **For Gmail**: Make sure you're using an App Password (not regular password if 2FA enabled)

### "Connection refused" or "timed out"
- **Cause**: Network issue or SMTP server down
- **Solution**: 
  - Verify internet connection is working
  - Try to ping `smtp.gmail.com`
  - Check if Gmail SMTP is accessible

### "Email not received"
- **Cause**: Email went to spam/junk folder
- **Solution**:
  - Check spam/junk folder
  - Add `noreply@naasplatform.com` to contacts
  - Test with `send_mail()` command above first

### Environment variables not loading
- **Cause**: Variables not set or not exported
- **Solution**:
  - Use `.env` file in backend/
  - Or set variables before starting Django
  - Verify with `echo $EMAIL_USER` (Linux/Mac) or `echo %EMAIL_USER%` (Windows)

### "Could not resolve hostname"
- **Cause**: SMTP_HOST is wrong or DNS not working
- **Solution**:
  - Verify `EMAIL_HOST = 'smtp.gmail.com'` in settings.py
  - Test DNS resolution: `nslookup smtp.gmail.com`

## SMTP Providers

Currently configured for **Gmail**. To use a different provider:

### Microsoft Outlook
```python
EMAIL_HOST = 'smtp.outlook.com'
EMAIL_PORT = 587
EMAIL_USE_TLS = True
# Use your Outlook email and password
```

### SendGrid
```python
EMAIL_HOST = 'smtp.sendgrid.net'
EMAIL_PORT = 587
EMAIL_USE_TLS = True
EMAIL_HOST_USER = 'apikey'
EMAIL_HOST_PASSWORD = os.environ.get('SENDGRID_API_KEY', '')
```

### AWS SES
```python
EMAIL_BACKEND = 'django_ses.SESBackend'
AWS_SES_REGION_NAME = 'us-east-1'  # or your region
AWS_SES_REGION_ENDPOINT = 'email.us-east-1.amazonaws.com'
```

### Custom SMTP Server
```python
EMAIL_HOST = 'your-smtp-server.com'
EMAIL_PORT = 587  # or 465 for TLS/SSL
EMAIL_USE_TLS = True  # or False if using port 465
EMAIL_HOST_USER = 'your-username'
EMAIL_HOST_PASSWORD = 'your-password'
```

## Security Best Practices

### ✅ DO
- Use App Passwords for Gmail (more secure than main password)
- Store credentials in environment variables (not in code)
- Use `.gitignore` to exclude `.env` file from version control
- Rotate passwords/app passwords periodically
- Use TLS/SSL for SMTP connections
- Monitor email logs for suspicious activity

### ❌ DON'T
- Hardcode email credentials in settings.py
- Commit `.env` file to git
- Use main Gmail password (use app password instead)
- Disable TLS verification in production
- Share email credentials with others

## Production Deployment

Before deploying to production:

1. **Set environment variables** on your server:
   ```bash
   export EMAIL_USER="production-email@gmail.com"
   export EMAIL_PASSWORD="production-app-password"
   ```

2. **Verify SMTP works** on production server:
   ```bash
   python manage.py shell
   # Run send_mail test (see Step 3 above)
   ```

3. **Monitor for errors** in production logs:
   - Check for SMTPAuthenticationError
   - Check for connection timeouts
   - Monitor email delivery success rate

4. **Set up email alerts** (optional):
   Add monitoring for failed email sends in your logging system

## Email Rate Limits

Gmail SMTP has rate limits:
- **Standard**: ~300 messages per day per account
- **Business**: Higher limits depending on plan

If you hit rate limits:
1. Use a business email account
2. Switch to SendGrid/AWS SES for higher volume
3. Implement email queuing system (e.g., Celery)

## Next Steps

1. ✅ Set EMAIL_USER and EMAIL_PASSWORD environment variables
2. ✅ Test email sending with `send_mail()` test
3. ✅ Restart Django: `python manage.py runserver`
4. ✅ Test OTP flow in application
5. ✅ Monitor email delivery for first few days
6. ✅ Set up email alerts if needed

## Additional Configuration

### Email Subject Prefix (Optional)
Add to settings.py to add prefix to all emails:
```python
EMAIL_SUBJECT_PREFIX = '[NaaS Platform] '
```

### Server Email (Optional)
For system emails (error notifications):
```python
SERVER_EMAIL = 'admin@naasplatform.com'
```

### Admin Email (Optional)
For admin notifications:
```python
ADMINS = [('Admin Name', 'admin-email@example.com')]
```

## Rollback to Console Backend (Development Only)

If you need to switch back to console (for development):

```python
# In settings.py
EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'
```

This will print emails to console instead of sending them.
