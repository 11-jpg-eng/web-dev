@echo off
chcp 65001 >nul
title Wenrenhua Studio - Start All Services
set "ROOT=%~dp0"
set "NODE_BIN=C:\Users\x1420\.workbuddy\binaries\node\versions\22.23.4-6"
set "PATH=%NODE_BIN%;%PATH%"
echo ============================================
echo   Wenrenhua Studio - Start All Services
echo ============================================
echo.

echo [1/3] Starting MySQL (port 3306)...
start "MySQL80" /MIN "D:\mysql-8.0.46-winx64\bin\mysqld.exe" --defaults-file=D:/mysql-8.0.46-winx64/my.ini --console
timeout /t 6 /nobreak >nul

echo [2/3] Starting Backend (port 8080)...
cd /d "%ROOT%backend"
start "Backend" /MIN cmd /c "node src/server.js >> server.log 2>&1"
timeout /t 4 /nobreak >nul

echo [3/3] Starting Frontend (port 5173)...
cd /d "%ROOT%frontend"
start "Frontend" /MIN cmd /c "npm run dev >> dev.log 2>&1"
timeout /t 6 /nobreak >nul

echo.
echo ============================================
echo   All services started!
echo   Frontend : http://127.0.0.1:5173
echo   Backend  : http://127.0.0.1:8080
echo   MySQL    : 127.0.0.1:3306 (wenrenhua)
echo   Project  : %ROOT%
echo ============================================
echo Keep this window open. Close the 3 service windows to stop.
pause
