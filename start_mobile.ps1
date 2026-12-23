# PowerShell Launcher for Kovai Fresh Supermarket React Native App
$root = $PSScriptRoot

Write-Host "============================================================" -ForegroundColor Green
Write-Host "  Starting Kovai Fresh Supermarket React Native Mobile App" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green

# 1. Reverse port 8000 for adb
Write-Host "[1/2] Routing backend port 8000 via ADB..." -ForegroundColor Cyan
adb reverse tcp:8000 tcp:8000 2>$null

# 2. Launch Metro
Write-Host "[2/2] Launching Metro Bundler..." -ForegroundColor Cyan
Set-Location "$root\mobile"
npm start
