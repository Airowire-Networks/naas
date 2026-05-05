# Quick Start - Backend and Frontend

## The Issue
Your backend was running on port 8000, but when you tried to run `npm run dev` in the same terminal, it stopped the backend. That's why Vite couldn't connect and showed "ECONNREFUSED 127.0.0.1:8000" errors.

**Solution**: Run backend and frontend in **separate terminals** so they're both active at the same time.

---

## Setup (One Time Only)

```bash
# From project root
npm install
cd backend
pip install -r requirements.txt  # If you have requirements.txt
cd ..
```

---

## Startup Steps

### Option 1: Using Batch Scripts (Recommended for Windows)

**Terminal 1: Start Backend**
```bash
START_BACKEND_ONLY.bat
```

Wait for message:
```
Starting development server at http://127.0.0.1:8000/
```

**Terminal 2: Start Frontend** (Open a NEW terminal window)
```bash
START_FRONTEND_ONLY.bat
```

Wait for message:
```
➜  Local:   http://localhost:8080/
```

Then access the app at: **http://localhost:8080/**

---

### Option 2: Manual Startup (If batch files don't work)

**Terminal 1: Initialize Backend**
```bash
cd backend
py -3 manage.py init_app
```

Should show:
```
[OK] Admin user ready
[OK] Initialization complete!

Login credentials:
  Email:    admin@airowire.com
  Password: Admin@1234
```

**Then in Terminal 1: Start Backend Server**
```bash
py -3 manage.py runserver 0.0.0.0:8000
```

Should show:
```
Starting development server at http://127.0.0.1:8000/
```

**Terminal 2: Initialize Frontend** (SEPARATE terminal)
```bash
npx update-browserslist-db@latest
npm run dev
```

Should show:
```
➜  Local:   http://localhost:8080/
```

---

## What's Running?

| Component | Port | URL | Notes |
|-----------|------|-----|-------|
| **Backend (Django)** | 8000 | http://127.0.0.1:8000/ | API server, must be running |
| **Frontend (Vite)** | 8080 | http://localhost:8080/ | React app, proxies `/api` to backend |

---

## Login Credentials

```
Email:    admin@airowire.com
Password: Admin@1234
```

---

## Troubleshooting

### "ECONNREFUSED 127.0.0.1:8000" in Frontend
**Problem**: Backend is not running
**Solution**: Check Terminal 1. Make sure it shows:
```
Starting development server at http://127.0.0.1:8000/
```

If not:
1. Stop frontend (Ctrl+C in Terminal 2)
2. Kill backend if stuck (Ctrl+Break in Terminal 1)
3. Start Step 1 again

### "Port 8000 already in use"
**Problem**: Another process is using port 8000
**Solution**:
```bash
# Find and kill process on port 8000
netstat -ano | find ":8000"
taskkill /PID <PID> /F
# Then restart
```

### "Port 8080 already in use"
Same as above, but for port 8080.

### "ImportError: No module named 'api'"
**Problem**: Python packages not installed
**Solution**:
```bash
cd backend
pip install -r requirements.txt
python manage.py init_app
```

### "UNIQUE constraint failed: api_customuser.email"
**Problem**: User already exists in database
**Solution**: This is fine, your admin user is already created. Just continue running the server.

---

## Key Points to Remember

✅ **Backend must be running for frontend to work**
✅ **Use SEPARATE terminal windows** for backend and frontend
✅ **Don't Ctrl+C the backend** unless you want to stop the app
✅ **Both should be running** when you access http://localhost:8080/
✅ **Check both terminals** for errors if something doesn't work

---

## Stopping the Application

1. **Frontend**: Press Ctrl+C in Terminal 2
2. **Backend**: Press Ctrl+Break in Terminal 1 (or Ctrl+C on some systems)

---

## Common Commands

### Run Migrations
```bash
cd backend
py -3 manage.py makemigrations
py -3 manage.py migrate
```

### Create a New User (via Django shell)
```bash
cd backend
py -3 manage.py shell
```

Then in Python shell:
```python
from api.models import CustomUser
user = CustomUser.objects.create_user(
    email='user@example.com',
    username='user',
    password='Password123'
)
exit()
```

### Reset Database (Delete all data - WARNING!)
```bash
cd backend
del db.sqlite3
py -3 manage.py migrate
py -3 manage.py init_app
```

---

## Next Steps

Once both are running:
1. Go to http://localhost:8080/
2. Login with admin@airowire.com / Admin@1234
3. Start using the app!

**Happy coding!** 🚀
