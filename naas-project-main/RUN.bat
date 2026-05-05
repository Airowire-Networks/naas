@echo off
REM Ultra-Simple NaaS Startup - No Database Server Needed!

cd /d "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main"

echo.
echo Starting NaaS Platform...
echo.

REM Create database and admin user
cd backend
py manage.py migrate >nul 2>&1
py manage.py create_admin 2>nul 1>nul
cd ..

REM Start both servers in separate windows
echo [1/2] Starting backend...
start "NaaS Backend" /D "%cd%\backend" cmd /c "py manage.py runserver 8000"

echo [2/2] Starting frontend...  
start "NaaS Frontend" /D "%cd%" cmd /c "npm run dev"

echo.
echo ✓ Servers starting...
echo.
echo Login: http://localhost:8080
echo Email: bharati.s@airowire.com
echo Password: Bharati@123
echo.
echo Wait 10 seconds for servers to fully start, then open browser.
echo.
pause
