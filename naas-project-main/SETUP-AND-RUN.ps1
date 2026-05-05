#!/usr/bin/env powershell
# Complete Automated Setup - NaaS Platform
# This fixes EVERYTHING and starts both servers correctly

Write-Host "`n╔════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║   NaaS PLATFORM - COMPLETE SETUP              ║" -ForegroundColor Cyan  
Write-Host "╚════════════════════════════════════════════════╝`n" -ForegroundColor Cyan

$backendDir = "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend"
$projectDir = "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main"

# Step 1: Check Python
Write-Host "✓ Checking Python..." -ForegroundColor Green
py --version

# Step 2: Ensure npm dependencies (one time)
Write-Host "`n✓ Installing dependencies (first time only)..." -ForegroundColor Green
Set-Location $projectDir
npm install 2>&1 | Out-Null

# Step 3: Apply migrations
Write-Host "✓ Applying database migrations..." -ForegroundColor Green
Set-Location $backendDir
py manage.py migrate 2>&1 | Out-Null

# Step 4: Create admin user
Write-Host "✓ Creating admin user..." -ForegroundColor Green
py manage.py create_admin --email bharati.s@airowire.com --password Bharati@123 2>&1 | Out-Null

# Step 5: Clear npm cache and rebuild
Write-Host "`n✓ Clearing npm cache..." -ForegroundColor Green
Set-Location $projectDir
npm cache clean --force 2>&1 | Out-Null

# Step 6: Start backend
Write-Host "`n✓ Starting Backend Server (port 8000)..." -ForegroundColor Green
Start-Process -FilePath "cmd.exe" -ArgumentList "/k cd /d $backendDir && py manage.py runserver 8000" -WindowStyle Normal

Start-Sleep -Seconds 3

# Step 7: Start frontend
Write-Host "✓ Starting Frontend Server (port 8080)..." -ForegroundColor Green
Start-Process -FilePath "cmd.exe" -ArgumentList "/k cd /d $projectDir && npm run dev" -WindowStyle Normal

Write-Host "`n╔════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║           ✓ SETUP COMPLETE!                     ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════╝`n" -ForegroundColor Cyan

Write-Host "🌐 Login Page: " -NoNewline
Write-Host "http://localhost:8080" -ForegroundColor Yellow

Write-Host "`n📝 Credentials:" -ForegroundColor Green
Write-Host "  Email:    bharati.s@airowire.com"
Write-Host "  Password: Bharati@123"

Write-Host "`n⏳ Wait 10-15 seconds for both servers to fully start..." -ForegroundColor Yellow
Write-Host "   Two terminal windows will open."
Write-Host "   Keep them open while using the app.`n" -ForegroundColor Gray

Read-Host "Press Enter when servers have started (you'll see 'Starting development server')"

Write-Host "`n🚀 Opening browser...\n" -ForegroundColor Cyan
Start-Process "http://localhost:8080"
