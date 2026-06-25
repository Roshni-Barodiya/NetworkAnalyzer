@echo off
title NetSentinel - Network Traffic Analyzer
color 0A

echo.
echo  ===================================================
echo    NetSentinel - Network Traffic Analyzer
echo    Starting all services...
echo  ===================================================
echo.

:: Check Node.js
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found. Install from https://nodejs.org
    pause
    exit /b 1
)

:: Check Python
where python >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python not found. Install from https://python.org
    pause
    exit /b 1
)

echo [1/4] Installing backend dependencies...
cd backend
if not exist node_modules (
    call npm install
)
cd ..

echo [2/4] Installing frontend dependencies...
cd frontend
if not exist node_modules (
    call npm install
)
cd ..

echo [3/4] Installing Python sniffer dependencies...
cd sniffer
pip install -r requirements.txt --quiet
cd ..

echo [4/4] Starting services...
echo.

:: Start backend in new window
start "NetSentinel Backend" cmd /k "cd backend && node server.js"

:: Wait for backend to initialize
timeout /t 3 /nobreak >nul

:: Start frontend in new window
start "NetSentinel Frontend" cmd /k "cd frontend && npm run dev"

:: Start sniffer in demo mode (no root needed on Windows by default)
start "NetSentinel Sniffer" cmd /k "cd sniffer && python sniffer.py --demo"

timeout /t 4 /nobreak >nul

echo.
echo  ===================================================
echo    All services started!
echo    Dashboard: http://localhost:5173
echo    Backend:   http://localhost:3001
echo  ===================================================
echo.
echo  Press any key to open the dashboard in your browser...
pause >nul

start http://localhost:5173
