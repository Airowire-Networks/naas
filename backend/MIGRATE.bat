@echo off
REM Apply all pending migrations

cd /d "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend"

echo Applying migrations...
py manage.py migrate

if errorlevel 1 (
    echo Error applying migrations!
    pause
    exit /b 1
)

echo.
echo ✓ All migrations applied!
echo.
echo Now run: py manage.py runserver 8000
echo.
pause
