@echo off
REM ============================================================
REM  NaaS Backend - One-Shot Startup (safe, never deletes data)
REM ============================================================
cd /d C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend

echo.
echo [1/4] Installing Python dependencies...
py -3 -m pip install -r requirements.txt --quiet
if %ERRORLEVEL% neq 0 (
    echo ERROR: pip install failed. Check your internet connection.
    pause & exit /b 1
)
echo OK

echo.
echo [2/4] Applying database migrations...
py -3 manage.py migrate
if %ERRORLEVEL% neq 0 (
    echo.
    echo ERROR: migrate failed.
    echo If you see "no such table" or "column not found", run RESET-DB.bat first.
    pause & exit /b 1
)
echo OK

echo.
echo [3/4] Creating admin user...
py -3 manage.py create_admin --email bharati.s@airowire.com --password Bharati@123
echo OK

echo.
echo [4/4] Starting Django backend on http://localhost:8000 ...
echo.
echo  App runs at  : http://localhost:8080  (start frontend separately)
echo  API runs at  : http://localhost:8000
echo  Admin login  : bharati.s@airowire.com / Bharati@123
echo.
echo Press Ctrl+C to stop the server.
echo.
py -3 manage.py runserver 8000
echo [2/3] Applying migrations to database...
py -3 manage.py migrate
if %ERRORLEVEL% neq 0 (
    echo [ERROR] migrate failed!
    pause
    exit /b 1
)
echo [OK] Migrations applied

echo.
echo [3/3] Starting Django server...
echo.
echo Server running at http://localhost:8081
echo.
echo Press Ctrl+C to stop
echo.

py -3 manage.py runserver 0.0.0.0:8081

pause
