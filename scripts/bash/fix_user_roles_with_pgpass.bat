@echo off
REM PostgreSQL User Role Fix using pgpass file

echo ============================================
echo PostgreSQL User Role Fix
echo ============================================
echo.

REM Create a .pgpass file for password authentication
setlocal enabledelayedexpansion
set APPDATA_PATH=%APPDATA%
set PGPASS_FILE=%APPDATA_PATH%\postgresql\pgpass.conf

REM Create directory if it doesn't exist
if not exist "%APPDATA_PATH%\postgresql" (
    mkdir "%APPDATA_PATH%\postgresql"
)

REM Create pgpass file with credentials (format: hostname:port:database:user:password)
(
    echo 127.0.0.1:5432:naas_db:naas_user:root123
    echo localhost:5432:naas_db:naas_user:root123
) > "%PGPASS_FILE%"

echo Created %PGPASS_FILE%

REM Set permissions to read-only (required by PostgreSQL)
icacls "%PGPASS_FILE%" /inheritance:r /grant:r "%USERNAME%:F" >nul

echo.
echo Connecting to PostgreSQL...

REM Run the SQL script
"C:\Program Files\PostgreSQL\16\bin\psql" -h 127.0.0.1 -U naas_user -d naas_db -f fix_user_roles.sql

if %ERRORLEVEL% EQ 0 (
    echo.
    echo ✅ Role fix complete! 
    echo.
    echo Next steps:
    echo   1. Refresh your app in the browser
    echo   2. Dashboard should now load without "Verifying permissions..." message
) else (
    echo.
    echo ❌ SQL execution failed.
    echo.
    echo Troubleshooting:
    echo   - Is PostgreSQL running?
    echo   - Is the database naas_db created?
    echo   - Try opening pgAdmin and running fix_user_roles.sql manually
)

pause
