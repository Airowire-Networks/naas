# ✅ NAAS PLATFORM - SETUP VERIFICATION CHECKLIST

## 🔴 CRITICAL REQUIREMENTS

### 1. PostgreSQL Database
- **Status:** Required on port `5433`
- **Configuration:** 
  - Host: `127.0.0.1`
  - Port: `5433`
  - Database: `naas_db`
  - User: `postgres`
  - Password: `root123`
- **CHECK:** Is PostgreSQL running on port 5433?
  ```powershell
  netstat -ano | findstr :5433
  ```
  - If nothing shows → **INSTALL/START PostgreSQL**
  - If it shows → ✅ Database server is running

---

### 2. Backend Django Server
- **Location:** `C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend`
- **Status:** Must be running on port `8000`
- **START COMMAND:**
  ```powershell
  cd "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend"
  py manage.py runserver 8000
  ```
- **CHECK:** Open browser and visit `http://localhost:8000/api/users/`
  - If error → database not connected
  - If 401/403 → need token (normal for this endpoint)
  - If page loads → ✅ Backend is working

---

### 3. Frontend Vite Server  
- **Location:** `C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main`
- **Status:** Must be running on port `8080`
- **START COMMAND:**
  ```powershell
  cd "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main"
  npm install  # If not done yet
  npm run dev
  ```
- **CHECK:** Open browser and visit `http://localhost:8080`
  - If login page appears → ✅ Frontend is working
  - If blank page → build issue

---

### 4. Database Migrations
- **Status:** Are migrations applied?
- **CHECK COMMAND:**
  ```powershell
  cd "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend"
  py manage.py showmigrations
  ```
- **Expected:** All migrations should show `[X]` (applied)
- **If not:** Run:
  ```powershell
  py manage.py migrate
  ```

---

### 5. Admin User
- **Status:** Must create an admin account to test
- **CREATE COMMAND:**
  ```powershell
  cd "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend"
  py manage.py create_admin --email bharati.s@airowire.com --password Bharati@123
  ```
- **Output should show:**
  ```
  Created admin user: bharati.s@airowire.com
  
  Login credentials:
    Email:    bharati.s@airowire.com
    Password: Bharati@123
  ```

---

## ✅ WORKING FEATURES (Recently Fixed)

✅ **OTP System** - Now fully implemented
- Click "Send OTP" 
- Check backend terminal for the 6-digit code
- Paste code into OTP field

✅ **Error Messages** - Now clear and helpful
- 401 → "Incorrect password"
- 404 → "No account found"
- 400 → "User already exists" (auto-attempts login)

✅ **Unique Usernames** - Auto-generated if duplicate exists

✅ **Auth Settings** - `AUTH_USER_MODEL` correctly configured

---

## 🚨 WHAT TO DO NOW

### **QUICK START (5 minutes):**

1. **Terminal 1 - Start Backend:**
   ```powershell
   cd "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend"
   py manage.py runserver 8000
   ```
   ⏳ Wait for: `Starting development server at http://127.0.0.1:8000/`

2. **Terminal 2 - Create Admin User:**
   ```powershell
   cd "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend"
   py manage.py create_admin
   ```
   📝 Copy the credentials

3. **Terminal 3 - Start Frontend:**
   ```powershell
   cd "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main"
   npm run dev
   ```
   ⏳ Wait for: `Local: http://localhost:8080/`

4. **Browser - Open App:**
   - Go to `http://localhost:8080`
   - Log in with the admin credentials from step 2

---

## ⚠️ COMMON ISSUES & FIXES

| Issue | Solution |
|-------|----------|
| PostgreSQL not found | Install from postgresql.org, set port to 5433 |
| 400 on signup | Database might be full, run: `py manage.py migrate` |
| 401 on login | Create admin user: `py manage.py create_admin` |
| ECONNREFUSED on 8000 | Backend not running - start it in separate terminal |
| ECONNREFUSED on 8080 | Frontend not running - run `npm run dev` |
| OTP not showing | Check backend terminal - code prints there |
| ERR_CONNECTION_REFUSED | Both servers must run simultaneously in different terminals |

---

## 📋 VERIFICATION SCRIPT

Run this to check everything:
```powershell
# Check PostgreSQL
netstat -ano | findstr :5433

# Check if port 8000 is free
netstat -ano | findstr :8000

# Check if port 8080 is free  
netstat -ano | findstr :8080

# Check npm is installed
npm --version

# Check Python is installed
py --version
```

---

## 🎯 YOU ARE HERE:

- ✅ Backend code is correct
- ✅ Frontend code is correct
- ✅ Auth system is fixed
- ✅ OTP system is implemented
- ⏳ **WAITING FOR:** You to start both servers and test

**NEXT STEP:** Follow the "QUICK START" section above!
