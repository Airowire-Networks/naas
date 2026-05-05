#!/usr/bin/env powershell
# Complete fix - migrations + restart

$backendDir = "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend"

Write-Host "`nFix: User creation error (500 Internal Server Error)" -ForegroundColor Yellow

Write-Host "`n[1/3] Creating migration for new user fields..." -ForegroundColor Cyan
Set-Location $backendDir
py manage.py makemigrations api 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "Migration creation had issues but continuing..." -ForegroundColor Yellow
}

Write-Host "`n[2/3] Applying migrations to database..." -ForegroundColor Cyan
py manage.py migrate 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Migration failed!" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host "`n[3/3] Starting backend server..." -ForegroundColor Cyan
Write-Host "`nBackend starting on http://localhost:8000`n" -ForegroundColor Green

py manage.py runserver 8000
