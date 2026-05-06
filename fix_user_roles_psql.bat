@echo off
REM PostgreSQL User Role Fix using psql

echo ============================================
echo PostgreSQL User Role Fix (via psql)
echo ============================================
echo.

REM Set PostgreSQL password
set PGPASSWORD=root123

echo Connecting to PostgreSQL...
echo.

REM Run the SQL script (connecting as postgres superuser)
"C:\Program Files\PostgreSQL\16\bin\psql" -h 127.0.0.1 -U postgres -d naas_db -f fix_user_roles.sql

if %ERRORLEVEL% EQ 0 (
    echo.
    echo ✅ Role fix complete! 
    echo.
    echo Next steps:
    echo   1. Refresh your app in the browser
    echo   2. Dashboard should now load without "Verifying permissions..." message
    echo.
) else (
    echo.
    echo ❌ SQL execution failed. Check the errors above.
    echo.
)

REM Clear password from memory
set PGPASSWORD=

pause
