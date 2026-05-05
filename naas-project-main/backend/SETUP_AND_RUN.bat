@echo off
REM Django Backend Startup - Complete Setup
REM This script performs full setup and startup of Django backend

setlocal enabledelayedexpansion

cd /d C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend

echo.
echo ======================================================
echo Django Backend - Complete Setup and Startup
echo ======================================================
echo.

REM Step 1: Check Python version
echo [Step 1/6] Checking Python installation...
py -3 --version >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo ERROR: Python 3 not found! Please install Python 3.x
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('py -3 --version') do set PYTHON_VERSION=%%i
echo OK: %PYTHON_VERSION%

REM Step 2: Check Django installation
echo.
echo [Step 2/6] Checking Django installation...
py -3 -m django --version >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo ERROR: Django not found!
    echo Installing Django and dependencies...
    py -3 -m pip install django djangorestframework djangorestframework-simplejwt django-cors-headers pillow --quiet
    if %ERRORLEVEL% neq 0 (
        echo ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
)
for /f "tokens=*" %%i in ('py -3 -m django --version') do set DJANGO_VERSION=%%i
echo OK: Django %DJANGO_VERSION%

REM Step 3: Delete old database and create fresh one
echo.
echo [Step 3/6] Setting up fresh database...
if exist db.sqlite3 (
    del /f db.sqlite3
    echo OK: Old database deleted
)

REM Step 4: Clear old migrations
echo.
echo [Step 4/6] Clearing old migrations...
for /f "delims=" %%f in ('dir api\migrations\*.py /b /s 2^>nul') do (
    if "%%f" not contain "__init__.py" (
        del /f "%%f"
    )
)
echo OK: Old migrations cleared

REM Step 5: Run fresh migrations
echo.
echo [Step 5/6] Creating and applying migrations...
echo Creating migrations...
py -3 manage.py makemigrations
if %ERRORLEVEL% neq 0 (
    echo ERROR: makemigrations failed
    pause
    exit /b 1
)
echo OK: Migrations created

echo Applying migrations...
py -3 manage.py migrate
if %ERRORLEVEL% neq 0 (
    echo ERROR: migrate failed
    pause
    exit /b 1
)
echo OK: Migrations applied

REM Step 6: Verify configuration
echo.
echo [Step 6/6] Running system checks...
py -3 manage.py check
if %ERRORLEVEL% neq 0 (
    echo WARNING: System checks found issues (but continuing)
)
echo OK: Ready to start server

REM Final: Start server
echo.
echo ======================================================
echo Starting Django Development Server
echo ======================================================
echo.
echo Server: http://127.0.0.1:8081/
echo Admin:  http://127.0.0.1:8081/admin/
echo API:    http://127.0.0.1:8081/api/
echo.
echo Press Ctrl+C to stop the server
echo.

py -3 manage.py runserver 0.0.0.0:8081

pause
