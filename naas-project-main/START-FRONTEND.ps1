# Start Frontend Dev Server with RBAC Enforcement
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Starting Frontend Dev Server" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Frontend will run on:" -ForegroundColor Green
Write-Host "  http://localhost:5173" -ForegroundColor Yellow
Write-Host ""
Write-Host "RBAC Features Enabled:" -ForegroundColor Green
Write-Host "  ✓ Role-based menu filtering" -ForegroundColor Green
Write-Host "  ✓ Route protection" -ForegroundColor Green
Write-Host "  ✓ Component-level access control" -ForegroundColor Green
Write-Host "  ✓ Auto-redirect to role landing page" -ForegroundColor Green
Write-Host ""
Write-Host "Press Ctrl+C to stop the server" -ForegroundColor Red
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Set-Location "$PSScriptRoot"
npm run dev
