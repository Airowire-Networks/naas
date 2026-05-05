@echo off
REM Fix user creation issue - add phone/address fields

cd /d "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend"

echo Creating migration for new user fields...
py manage.py makemigrations api

echo.
echo Applying migration...
py manage.py migrate

echo.
echo ✓ User fields updated!
echo.
echo Restart the backend server and try adding a user again.
echo.
pause
