@echo off
REM Start Frontend Dev Server with RBAC Enforcement
REM This will run Vite dev server on http://localhost:5173

cls
echo ========================================
echo Starting Frontend Dev Server
echo ========================================
echo.
echo Frontend will be available at:
echo   http://localhost:5173
echo.
echo Press Ctrl+C to stop
echo ========================================
echo.

cd /d "%~dp0"
npm run dev
pause
