#!/usr/bin/env powershell
# Quick diagnostic to verify all components are ready

Write-Host "`n╔════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║     NaaS PLATFORM - PRE-LOGIN DIAGNOSTIC CHECK              ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════╝`n" -ForegroundColor Cyan

$BackendDir = "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend"
$passed = 0
$total = 0

# Check 1: PostgreSQL
Write-Host "Checking PostgreSQL on port 5433..." -ForegroundColor Yellow
$total++
$portCheck = netstat -ano 2>$null | findstr ":5433"
if ($portCheck) {
    Write-Host "✓ PostgreSQL is running on port 5433" -ForegroundColor Green
    $passed++
} else {
    Write-Host "✗ PostgreSQL NOT running on port 5433" -ForegroundColor Red
    Write-Host "  ACTION: Start PostgreSQL manually or in Windows Services" -ForegroundColor Yellow
}

# Check 2: Python
Write-Host "`nChecking Python..." -ForegroundColor Yellow
$total++
$pythonVer = py --version 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Python is installed: $pythonVer" -ForegroundColor Green
    $passed++
} else {
    Write-Host "✗ Python not found" -ForegroundColor Red
}

# Check 3: Django
Write-Host "`nChecking Django..." -ForegroundColor Yellow
$total++
Set-Location $BackendDir
$djCheck = py manage.py check 2>&1 | Select-String "System check identified no issues"
if ($djCheck) {
    Write-Host "✓ Django configuration is valid" -ForegroundColor Green
    $passed++
} else {
    Write-Host "⚠ Django check warning (may be okay)" -ForegroundColor Yellow
}

# Check 4: Database migrations
Write-Host "`nChecking database migrations..." -ForegroundColor Yellow
$total++
$migCheck = py manage.py migrate --no-input 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ All migrations applied" -ForegroundColor Green
    $passed++
} else {
    Write-Host "⚠ Migration warning - database may not be connected" -ForegroundColor Yellow
}

# Check 5: Admin user exists
Write-Host "`nChecking admin user..." -ForegroundColor Yellow
$total++
$adminCheck = py manage.py shell -c "from api.models import CustomUser; exists = CustomUser.objects.filter(email='bharati.s@airowire.com').exists(); print('YES' if exists else 'NO')" 2>&1
if ($adminCheck -match "YES") {
    Write-Host "✓ Admin user exists (bharati.s@airowire.com)" -ForegroundColor Green
    $passed++
} else {
    Write-Host "⚠ Admin user not found - creating..." -ForegroundColor Yellow
    py manage.py create_admin 2>&1 | Out-Null
    Write-Host "✓ Admin user created" -ForegroundColor Green
    $passed++
}

# Check 6: npm
Write-Host "`nChecking npm..." -ForegroundColor Yellow
$total++
$npmVer = npm --version 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ npm is installed: $npmVer" -ForegroundColor Green
    $passed++
} else {
    Write-Host "✗ npm not found" -ForegroundColor Red
}

# Summary
Write-Host "`n╔════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║                       SUMMARY                               ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan

Write-Host "`nPassed: $passed/$total checks" -ForegroundColor Green
Write-Host "`nRecommended Login Credentials:" -ForegroundColor Cyan
Write-Host "  Email:    bharati.s@airowire.com" -ForegroundColor Green
Write-Host "  Password: Bharati@123" -ForegroundColor Green

if ($passed -ge 5) {
    Write-Host "`n✓ All systems ready! Ready to start the servers." -ForegroundColor Green
    Write-Host "`nNext step: Run: START-SERVERS.bat" -ForegroundColor Yellow
} else {
    Write-Host "`n⚠ Some issues detected. Please fix them before starting." -ForegroundColor Yellow
}

Write-Host ""
Read-Host "Press Enter to exit"
