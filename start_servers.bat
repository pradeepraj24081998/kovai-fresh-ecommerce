@echo off
echo ============================================================
echo   Starting Kovai Fresh Supermarket Full-Stack Servers
echo ============================================================

echo [1/2] Launching Django Backend on http://localhost:8000...
start "Backend - Django (Port 8000)" cmd /k "cd /d %~dp0 && call .\venv\Scripts\activate.bat && python backend\manage.py runserver 0.0.0.0:8000"

timeout /t 2 /nobreak >nul

echo [2/2] Launching Next.js Frontend on http://localhost:3000...
start "Frontend - Next.js (Port 3000)" cmd /k "cd /d %~dp0frontend && npm run dev"

echo ============================================================
echo   Both servers have been launched in separate windows!
echo   - Customer Storefront:  http://localhost:3000
echo   - Executive Admin SaaS: http://localhost:3000/admin
echo   - Driver Mobile Portal: http://localhost:3000/driver
echo   - Backend Swagger Docs: http://localhost:8000/api/docs/
echo ============================================================
