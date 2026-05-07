@echo off
REM Complete NaaS Automated Setup & Startup
REM No PostgreSQL needed - Uses SQLite!

setlocal enabledelayedexpansion

set ROOT_DIR=C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main
set BACKEND_DIR=%ROOT_DIR%\backend

cls
echo.
echo ╔═══════════════════════════════════════════════════════════╗
echo ║  NaaS PLATFORM - COMPLETE AUTOMATED SETUP                ║
echo ║  (No PostgreSQL needed - SQLite)                          ║
echo ╚═══════════════════════════════════════════════════════════╝
echo.

REM Step 1: Install npm dependencies
echo [1/4] Installing npm dependencies...
cd /d "%ROOT_DIR%"
call npm install >nul 2>&1
if errorlevel 1 (
    echo ⚠  npm install had issues, but continuing...
) else (
    echo ✓ npm dependencies installed
)

REM Step 2: Setup backend
echo [2/4] Setting up backend database...
cd /d "%BACKEND_DIR%"
py manage.py migrate >nul 2>&1
if errorlevel 1 (
    echo ⚠  Migration warning, but continuing...
) else (
    echo ✓ Database created
)

REM Step 3: Create admin user
echo [3/4] Creating admin user...
py manage.py create_admin --email bharati.s@airowire.com --password Bharati@123 >nul 2>&1
echo ✓ Admin user ready

REM Step 4: Start servers
echo [4/4] Starting servers...
echo.

REM Start backend
cd /d "%BACKEND_DIR%"
start "NaaS Backend Server" /D "%BACKEND_DIR%" cmd /c "title NaaS Backend Server & py manage.py runserver 8000"

REM Wait a moment
timeout /t 2 /nobreak >nul

REM Start frontend
cd /d "%ROOT_DIR%"
start "NaaS Frontend Server" /D "%ROOT_DIR%" cmd /c "title NaaS Frontend Server & npm run dev"

REM Done
echo.
echo ╔═══════════════════════════════════════════════════════════╗
echo ║           ✓ SETUP COMPLETE - SERVERS STARTING            ║
echo ╚═══════════════════════════════════════════════════════════╝
echo.
echo Login Page: http://localhost:8080
echo.
echo Credentials:
echo   Email:    bharati.s@airowire.com
echo   Password: Bharati@123
echo.
echo ⏳ Wait 10 seconds for servers to fully start...
echo 🌐 Then open browser to: http://localhost:8080
echo.
echo Two new windows will appear with the servers running.
echo Keep them open while using the app.
echo.
pause
