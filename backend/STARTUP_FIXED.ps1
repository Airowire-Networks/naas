# Fixed Backend Startup Script (PowerShell)
# Handles system restarts properly by auto-migrating and initializing

Set-Location "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend"

Write-Host ""
Write-Host "================================" -ForegroundColor Cyan
Write-Host "Django Backend Fixed Startup" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# Check if database exists
if (Test-Path "db.sqlite3") {
    Write-Host "[INFO] Found existing database, applying migrations..." -ForegroundColor Yellow
} else {
    Write-Host "[INFO] Database not found, will be created with migrations" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "[1/3] Creating migrations for any new models..." -ForegroundColor Cyan
python manage.py makemigrations api

if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] makemigrations failed!" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}
Write-Host "[OK] Migrations created" -ForegroundColor Green

Write-Host ""
Write-Host "[2/3] Applying migrations to database..." -ForegroundColor Cyan
python manage.py migrate

if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] migrate failed!" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}
Write-Host "[OK] Migrations applied" -ForegroundColor Green

Write-Host ""
Write-Host "[3/3] Starting Django server..." -ForegroundColor Cyan
Write-Host ""
Write-Host "Server running at http://localhost:8081" -ForegroundColor Yellow
Write-Host ""
Write-Host "Press Ctrl+C to stop" -ForegroundColor Yellow
Write-Host ""

python manage.py runserver 0.0.0.0:8081

Read-Host "Press Enter to exit"
