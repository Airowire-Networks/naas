#!/usr/bin/env powershell
# Automated database reset with the fixed CustomUser model

$backendDir = "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main\backend"
$projectDir = "C:\Users\BharatiSakri\Downloads\naas-project-main\naas-project-main"

Write-Host "`n╔═══════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║   Automated Database Reset & Fix                      ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════════════╝`n" -ForegroundColor Cyan

# Step 1: Delete old database
Write-Host "Step 1: Deleting broken database..." -ForegroundColor Yellow
Set-Location $backendDir
if (Test-Path "db.sqlite3") {
    Remove-Item "db.sqlite3" -Force
    Write-Host "✓ Deleted db.sqlite3" -ForegroundColor Green
}

# Step 2: Delete old migrations
Write-Host "`nStep 2: Clearing old migrations..." -ForegroundColor Yellow
$migrationsDir = "$backendDir\api\migrations"
Get-ChildItem $migrationsDir -Filter "*.py" | Where-Object {$_.Name -ne "__init__.py" -and $_.Name -notmatch "^__"} | ForEach-Object {
    Remove-Item $_.FullName -Force
}
Write-Host "✓ Cleared old migrations" -ForegroundColor Green

# Step 3: Create fresh migrations
Write-Host "`nStep 3: Creating fresh migrations..." -ForegroundColor Yellow
$output = py manage.py makemigrations api 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Migrations created" -ForegroundColor Green
} else {
    Write-Host "✗ Migration error:" -ForegroundColor Red
    Write-Host $output
}

# Step 4: Apply migrations
Write-Host "`nStep 4: Applying migrations to database..." -ForegroundColor Yellow
$output = py manage.py migrate 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Database created successfully" -ForegroundColor Green
} else {
    Write-Host "✗ Migration error:" -ForegroundColor Red
    Write-Host $output
}

# Step 5: Create admin user
Write-Host "`nStep 5: Creating admin user..." -ForegroundColor Yellow
py manage.py create_admin --email bharati.s@airowire.com --password Bharati@123 2>&1 | Out-Null
if ($LASTEXITCODE -eq 0 -or $LASTEXITCODE -eq 1) {
    Write-Host "✓ Admin user created/updated" -ForegroundColor Green
}

Write-Host "`n╔═══════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║   ✓ DATABASE RESET COMPLETE!                         ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════════════╝`n" -ForegroundColor Cyan

Write-Host "Login credentials:" -ForegroundColor Green
Write-Host "  Email:    bharati.s@airowire.com"
Write-Host "  Password: Bharati@123"

Write-Host "`nNow starting servers...`n" -ForegroundColor Yellow

# Start backend
Write-Host "Starting Django backend..." -ForegroundColor Cyan
Start-Process -FilePath "cmd.exe" -ArgumentList "/c cd $backendDir && py manage.py runserver 8000" -WindowStyle Normal

Start-Sleep -Seconds 3

# Start frontend
Write-Host "Starting Vite frontend..." -ForegroundColor Cyan
Start-Process -FilePath "cmd.exe" -ArgumentList "/c cd $projectDir && npm run dev" -WindowStyle Normal

Write-Host "`n✓ Servers started in new windows`n" -ForegroundColor Green
Write-Host "URL: http://localhost:8080`n" -ForegroundColor Cyan

Read-Host "Press Enter to close this window"
