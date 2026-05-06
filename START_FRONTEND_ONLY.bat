@echo off
REM Frontend Startup Script
REM Run this from the project root in a SEPARATE terminal while backend is running

echo.
echo ========================================
echo NaaS Platform - Frontend Startup
echo ========================================
echo.

echo Make sure the backend is running in another terminal on http://127.0.0.1:8000/
echo.

echo Updating browserslist database...
call npx update-browserslist-db@latest

echo.
echo Starting Vite development server...
echo.
call npm run dev

pause
