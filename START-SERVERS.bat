@echo off
REM Setup and Start NaaS Platform
set BACKEND_DIR=C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend
set ROOT_DIR=C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main

echo.
echo ============================================================
echo    NaaS PLATFORM - Starting Servers
echo ============================================================
echo.

echo [1/5] Checking Python...
py --version
if errorlevel 1 (
    echo ERROR: Python not found. Please install Python 3.8+
    pause
    exit /b 1
)

echo [2/5] Installing Python packages (first run installs, subsequent runs are fast)...
cd /d "%BACKEND_DIR%"
py -m pip install -r requirements.txt --quiet
if errorlevel 1 (
    echo WARNING: pip install had errors. Continuing anyway...
)
echo OK - Packages installed

echo [3/5] Applying database migrations...
py manage.py migrate
if errorlevel 1 (
    echo ERROR: Migration failed!
    echo TIP: Run RESET-DB.bat to reset the database and try again.
    pause
    exit /b 1
)
echo OK - Migrations applied

echo [4/5] Creating admin user (bharati.s@airowire.com)...
py manage.py create_admin --email bharati.s@airowire.com --password Bharati@123
echo OK

echo [5/5] Starting servers...
start "Django Backend" cmd /k "cd /d %BACKEND_DIR% && echo Backend starting on http://localhost:8000 && py manage.py runserver 8000"
timeout /t 3 /nobreak >nul
start "Vite Frontend" cmd /k "cd /d %ROOT_DIR% && echo Frontend starting on http://localhost:8080 && npm run dev"

echo.
echo ============================================================
echo    SERVERS STARTED
echo ============================================================
echo.
echo  App URL  : http://localhost:8080
echo  API URL  : http://localhost:8000
echo.
echo  Login    : bharati.s@airowire.com
echo  Password : Bharati@123
echo.
echo  Two windows opened. Wait 5 seconds then open the browser.
echo ============================================================
echo.
pause
