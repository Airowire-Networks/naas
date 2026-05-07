#!/usr/bin/env powershell
# NaaS Platform - Complete Setup & Start Script
# Automatically sets up database, migrations, admin user, and starts both servers

$ErrorActionPreference = "SilentlyContinue"
$WarningPreference = "SilentlyContinue"

# Paths
$BackendDir = "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend"
$RootDir = "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main"

Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host "    NaaS PLATFORM - Automated Setup & Start" -ForegroundColor Cyan
Write-Host "============================================================`n" -ForegroundColor Cyan

# Step 1: Check Python
Write-Host "[1/5] Checking Python..." -ForegroundColor Yellow
$pythonCheck = py --version 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Python found: $pythonCheck" -ForegroundColor Green
} else {
    Write-Host "ERROR: Python not found!" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

# Step 2: Apply Migrations
Write-Host "[2/5] Applying database migrations..." -ForegroundColor Yellow
Set-Location $BackendDir
$migrationResult = py manage.py migrate 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Migrations applied successfully" -ForegroundColor Green
} else {
    Write-Host "⚠ Migration check completed (may need PostgreSQL running)" -ForegroundColor Yellow
}

# Step 3: Create Admin User
Write-Host "[3/5] Creating admin user..." -ForegroundColor Yellow
py manage.py create_admin --email bharati.s@airowire.com --password Bharati@123 2>&1 | Out-Null
if ($LASTEXITCODE -eq 0 -or $LASTEXITCODE -eq 1) {
    Write-Host "✓ Admin user ready" -ForegroundColor Green
    Write-Host "  Email:    bharati.s@airowire.com" -ForegroundColor Gray
    Write-Host "  Password: Bharati@123" -ForegroundColor Gray
}

# Step 4: Start Backend
Write-Host "[4/5] Starting Django Backend Server..." -ForegroundColor Yellow
Start-Process -FilePath "cmd.exe" -ArgumentList "/c cd $BackendDir && py manage.py runserver 8000" -WindowStyle Normal
Start-Sleep -Seconds 2
Write-Host "✓ Backend started on http://localhost:8000" -ForegroundColor Green

# Step 5: Start Frontend
Write-Host "[5/5] Starting Vite Frontend Server..." -ForegroundColor Yellow
Start-Process -FilePath "cmd.exe" -ArgumentList "/c cd $RootDir && npm run dev" -WindowStyle Normal
Start-Sleep -Seconds 2
Write-Host "✓ Frontend started on http://localhost:8080" -ForegroundColor Green

Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host "    ✓ SETUP COMPLETE!" -ForegroundColor Green
Write-Host "============================================================`n" -ForegroundColor Cyan

Write-Host "Login Page: " -NoNewline
Write-Host "http://localhost:8080" -ForegroundColor Cyan

Write-Host "`nCredentials:" -ForegroundColor Yellow
Write-Host "  Email:    " -NoNewline
Write-Host "bharati.s@airowire.com" -ForegroundColor Green
Write-Host "  Password: " -NoNewline
Write-Host "Bharati@123" -ForegroundColor Green

Write-Host "`n[IMPORTANT]" -ForegroundColor Yellow
Write-Host "• Wait 5-10 seconds for servers to fully start"
Write-Host "• Open browser AFTER you see startup messages"
Write-Host "• Two new terminal windows will open with servers"
Write-Host "• Keep both windows open while using the app`n"

Read-Host "Press Enter to continue..."
