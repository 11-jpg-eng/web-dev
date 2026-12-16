@echo off
chcp 65001 >nul
title Wenrenhua Studio - Remove Auto Start (Admin Required)

echo ============================================================
echo   Remove Wenrenhua Studio auto-start
echo ============================================================
echo.

net session >nul 2>&1
if %errorlevel% neq 0 (
  echo [ERROR] Please run as Administrator.
  pause
  exit /b 1
)

echo [1/3] Removing scheduled task WenrenhuaServices...
schtasks /Delete /TN "WenrenhuaServices" /F

echo [2/3] Stopping guard + backend + frontend processes...
for /f "tokens=1" %%a in ('tasklist /FI "WINDOWTITLE eq Wenrenhua Services Guard*" /NH 2^>nul ^| findstr /I "cmd.exe"') do taskkill /F /PID %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8080" ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173" ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1

echo [3/3] Removing MySQL80 service...
net stop MySQL80 >nul 2>&1
"D:\mysql-8.0.46-winx64\bin\mysqld.exe" --remove MySQL80 >nul 2>&1

echo.
echo Done. Auto-start removed. Services are stopped.
echo (Database data in D:\mysql-8.0.46-winx64\data is NOT deleted.)
echo.
pause
