@echo off
echo ============================================================
echo   Starting Kovai Fresh Supermarket React Native Mobile App
echo ============================================================

echo [1/2] Setting up reverse proxy for Android device/emulator...
adb reverse tcp:8000 tcp:8000 2>nul

echo [2/2] Starting Metro Bundler...
cd /d %~dp0mobile
npm start

pause
