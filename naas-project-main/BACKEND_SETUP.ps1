
# Backend Setup Script for Django
# This script sets up and runs the Django backend server

param(
    [switch]$Reset = $false
)

$backendPath = "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend"

Write-Host "================================" -ForegroundColor Green
Write-Host "Django Backend Setup" -ForegroundColor Green
Write-Host "================================" -ForegroundColor Green
Write-Host ""

# Change to backend directory
Set-Location $backendPath
Write-Host "Working directory: $(Get-Location)" -ForegroundColor Cyan

# Step 1: Reset database if requested
if ($Reset) {
    Write-Host ""
    Write-Host "[Step 1] Removing old database..." -ForegroundColor Yellow
    if (Test-Path "db.sqlite3") {
        Remove-Item "db.sqlite3" -Force
        Write-Host "OK: Database deleted" -ForegroundColor Green
    }
    
    Write-Host ""
    Write-Host "[Step 2] Clearing migrations..." -ForegroundColor Yellow
    $migrationFiles = Get-ChildItem "api\migrations\*.py" -Exclude "__init__.py" -ErrorAction SilentlyContinue
    if ($migrationFiles) {
        $migrationFiles | Remove-Item -Force
        Write-Host "OK: Migrations cleared (except __init__.py)" -ForegroundColor Green
    }
}

# Step 2: Create migrations
Write-Host ""
Write-Host "[Step 3] Creating migrations..." -ForegroundColor Yellow
py -3 manage.py makemigrations
if ($LASTEXITCODE -eq 0) {
    Write-Host "OK: Migrations created" -ForegroundColor Green
} else {
    Write-Host "ERROR: Migration creation failed" -ForegroundColor Red
    Write-Host "Make sure Python 3 is installed and in PATH" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

# Step 3: Run migrations
Write-Host ""
Write-Host "[Step 4] Running migrations..." -ForegroundColor Yellow
py -3 manage.py migrate
if ($LASTEXITCODE -eq 0) {
    Write-Host "OK: Migrations applied" -ForegroundColor Green
} else {
    Write-Host "ERROR: Migration failed. Check database." -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

# Step 4: Start server
Write-Host ""
Write-Host "[Step 5] Starting Django server..." -ForegroundColor Yellow
Write-Host "Server will run at http://localhost:8081" -ForegroundColor Cyan
Write-Host "Press Ctrl+C to stop" -ForegroundColor Cyan
Write-Host ""

py -3 manage.py runserver 0.0.0.0:8081

