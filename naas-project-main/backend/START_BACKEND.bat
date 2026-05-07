@echo off
REM Backend Startup Script

cd /d C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend

echo.
echo ================================
echo Django Backend Startup
echo ================================
echo.

REM Run migrations (safe - does not delete data)
echo [1/3] Running database migrations...
py -3 manage.py migrate
if %ERRORLEVEL% neq 0 (
    echo ERROR: migrate failed!
    pause
    exit /b 1
)
echo OK

REM Seed default users (admin + engineering)
echo.
echo [2/3] Seeding default users...
py -3 manage.py init_app
if %ERRORLEVEL% neq 0 (
    echo WARNING: init_app had issues, continuing...
)
echo OK

REM Start server on port 8000 (matches vite proxy)
echo.
echo [3/3] Starting Django server on port 8000...
echo.
echo   Admin user    : admin@airowire.com / Admin@1234
echo   Frontend URL  : http://localhost:8080
echo   Backend URL   : http://localhost:8000
echo.
echo Press Ctrl+C to stop
echo.

py -3 manage.py runserver 8000

pause
