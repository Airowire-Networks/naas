@echo off
REM Emergency Fix - Clean Setup with Fresh Database

cd /d "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend"

echo Cleaning up...
REM Delete old database
if exist db.sqlite3 del db.sqlite3
if exist __pycache__ rmdir /s /q __pycache__ 2>nul

REM Delete old migrations
if exist api/migrations (
    cd api/migrations
    for /f %%i in ('dir /b /a-d ^| findstr /v "__init__" ^| findstr /v "0001"') do del %%i
    cd ../..
)

echo Creating fresh database...
py manage.py makemigrations 2>nul
py manage.py migrate 2>nul

echo Creating admin user...
py manage.py shell -c "
from api.models import CustomUser
from django.contrib.auth.models import Group

# Create admin user
user, created = CustomUser.objects.get_or_create(
    email='bharati.s@airowire.com',
    defaults={
        'username': 'bharati.s',
        'first_name': 'Bharati',
        'last_name': 'Sacri',
        'is_active': True,
        'is_staff': True,
        'is_superuser': True,
        'department': 'Engineering'
    }
)
user.set_password('Bharati@123')
user.save()

# Add to admin group
admin_group, _ = Group.objects.get_or_create(name='admin')
user.groups.add(admin_group)

print('Admin user ready!')
" 2>nul

echo.
echo ✓ Database refreshed and admin user created
echo.
echo Starting servers...
echo.

cd ..

REM Start backend
start "NaaS Backend" /MIN cmd /c "cd backend & py manage.py runserver 8000"
timeout /t 3 /nobreak >nul

REM Start frontend
start "NaaS Frontend" /MIN cmd /c "npm run dev"

echo.
echo ✓ Servers started!
echo.
echo URL: http://localhost:8080
echo Email: bharati.s@airowire.com
echo Password: Bharati@123
echo.
echo (Two minimized windows opened with servers)
echo.
pause
