@echo off
REM Fix User Roles using Docker Compose and psql

echo ============================================
echo PostgreSQL User Role Fix
echo ============================================
echo.

REM Check if Docker is running
docker ps >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Docker is not running!
    echo.
    echo Please start Docker Desktop and try again, or manually run the SQL in pgAdmin:
    echo   File: fix_user_roles.sql
    echo.
    pause
    exit /b 1
)

echo ✅ Docker is running

REM Start containers if not running
echo.
echo Starting containers...
docker-compose up -d db
timeout /t 5 /nobreak

REM Run the SQL script
echo.
echo Executing SQL fix...
docker-compose exec -T db psql -U naas_user -d naas_db -f /dev/stdin < fix_user_roles.sql

if %ERRORLEVEL% EQ 0 (
    echo.
    echo ✅ Role fix complete! 
    echo.
    echo Next steps:
    echo   1. Refresh your app in the browser
    echo   2. Dashboard should now load without "Verifying permissions..." message
) else (
    echo.
    echo ❌ SQL execution failed. See errors above.
)

echo.
pause
