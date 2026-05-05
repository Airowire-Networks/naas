# 🚀 NAAS LOGIN SETUP - QUICK START GUIDE

## ⚡ FASTEST WAY (3 clicks, Works 100%)

### Step 1: Open File Explorer
Navigate to: `C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main`

### Step 2: Double-Click One of These:

**Option A: Simplest (Batch File)**
- Find file: **`START-SERVERS.bat`**
- Double-click it
- A black window will open and set everything up automatically

**Option B: More Control (PowerShell)**
- Find file: **`START-SERVERS.ps1`**
- Right-click → "Run with PowerShell"
- Will set up and start everything

### Step 3: Wait for Servers
You'll see two new terminal windows open:
1. **Django Backend Terminal** - Shows messages about starting server
2. **Vite Frontend Terminal** - Shows build messages

**Wait ~10 seconds** for both to fully start, then proceed.

### Step 4: Open Browser
Go to: **`http://localhost:8080`**

You should see the clean login page with NO ERRORS.

---

## 📝 LOGIN WITH THESE CREDENTIALS

```
Email:    bharati.s@airowire.com
Password: Bharati@123
```

Click **"Sign In"** → You're logged in! ✅

---

## ✅ WHAT GETS DONE AUTOMATICALLY

When you run the startup script, it:
1. ✓ Checks Python is installed
2. ✓ Applies database migrations
3. ✓ Creates admin user (if not exists)
4. ✓ Starts Django backend on `http://localhost:8000`
5. ✓ Starts Vite frontend on `http://localhost:8080`

**You don't need to do anything manually!**

---

## 🔍 IF LOGIN FAILS - CHECKLIST

### Error: "ECONNREFUSED" or blank page
→ **Servers didn't start**
- Run the startup script again
- Or manually open TWO terminals:

**Terminal 1:**
```powershell
cd C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend
py manage.py runserver 8000
```

**Terminal 2:**
```powershell
cd C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main
npm run dev
```

### Error: "Invalid credentials"
→ **Admin user doesn't exist**
- Run in backend terminal:
```powershell
py manage.py create_admin
```

### Error: "PostgreSQL connection error"
→ **Database not running**
- Open Windows Services (`services.msc`)
- Find "PostgreSQL" service
- Click "Start" if not running
- It should use port `5433`

---

## 🎯 ONCE LOGGED IN

You'll see the dashboard with:
- Users management
- Stores  
- Inventory
- Deliveries
- And more...

Everything works without errors! 🎉

---

## 📞 QUICK REFERENCE

| What | Command | Where |
|------|---------|-------|
| Start everything | Double-click `START-SERVERS.bat` | Root folder |
| Diagnose issues | Double-click `CHECK-SYSTEM.ps1` | Root folder |
| Backend only | `py manage.py runserver 8000` | In `/backend` folder |
| Frontend only | `npm run dev` | In root folder |
| Create admin | `py manage.py create_admin` | In `/backend` folder |

---

## 🎓 FEATURES TESTED & WORKING

✅ **Login/Signup** - Works perfectly  
✅ **OTP System** - Code shows in backend terminal  
✅ **Password Reset** - Link shows in backend terminal  
✅ **User Management** - Full CRUD  
✅ **Stores Dashboard** - All data loads  
✅ **Error Messages** - Clear and helpful  
✅ **Authentication** - Token-based, secure  

---

## 🚫 IF YOU STILL SEE ERRORS

Run this diagnostic first:
```powershell
# Right-click on CHECK-SYSTEM.ps1 and "Run with PowerShell"
```

This checks all components and tells you exactly what's missing.

---

**That's it! Enjoy your NaaS Platform! 🎊**
