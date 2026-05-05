@echo off
REM RESET DATABASE: wipes everything and rebuilds from scratch
REM Use this when you see migration errors or "no such table" errors

cd /d "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend"

echo.
echo WARNING: This will DELETE all data and recreate the database.
echo Press Ctrl+C to cancel, or any key to continue...
pause >nul

echo [1/4] Deleting database...
if exist db.sqlite3 del /f db.sqlite3
echo OK

echo [2/4] Removing old migration files (keeping __init__.py)...
cd api\migrations
for /f %%i in ('dir /b /a-d 2^>nul ^| findstr /v "__init__" ^| findstr /v ".pyc"') do del /f "%%i"
cd ..\..
echo OK

echo [3/4] Creating fresh migrations...
py manage.py makemigrations api
py manage.py migrate
if errorlevel 1 (
    echo ERROR: Migration failed!
    pause
    exit /b 1
)
echo OK

echo [4/4] Creating admin user...
py manage.py create_admin --email bharati.s@airowire.com --password Bharati@123
echo.
echo ============================================================
echo  Database reset complete!
echo  Login: bharati.s@airowire.com / Bharati@123
echo ============================================================
pause

echo.
echo Creating admin user...
py manage.py create_admin --email bharati.s@airowire.com --password Bharati@123

echo.
echo ✓ FIXED! Now run the server:
echo.
echo   py manage.py runserver 8000
echo.
pause
