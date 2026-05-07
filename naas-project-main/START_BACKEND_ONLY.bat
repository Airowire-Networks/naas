@echo off
REM Full Application Startup Script - Backend and Frontend
REM Run this from the project root to start both backend and frontend

setlocal enabledelayedexpansion

echo.
echo ========================================
echo NaaS Platform - Full Startup
echo ========================================
echo.

REM Step 1: Initialize Backend
echo [STEP 1] Initializing backend...
cd /d backend

echo Running migrations and admin setup...
py -3 manage.py init_app

if %ERRORLEVEL% neq 0 (
    echo ERROR: Backend initialization failed!
    pause
    exit /b 1
)

echo.
echo [STEP 2] Starting backend server...
echo WARNING: Keep this window open. The backend will run here.
echo.
echo Starting Django development server on http://127.0.0.1:8000/
echo.

REM Start backend in this window
py -3 manage.py runserver 0.0.0.0:8000

pause
