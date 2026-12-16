@echo off
chcp 65001 >nul
title Wenrenhua Studio - Remove Auto Start (Admin Required)

echo ============================================
echo   Remove Wenrenhua Studio auto-start
echo ============================================
echo.

net session >nul 2>&1
if %errorlevel% neq 0 (
  echo [ERROR] Please run as Administrator.
  pause
  exit /b 1
)

echo [1/2] Removing scheduled task WenrenhuaServices...
schtasks /Delete /TN "WenrenhuaServices" /F

echo [2/2] Removing MySQL80 service...
net stop MySQL80 >nul 2>&1
"D:\mysql-8.0.46-winx64\bin\mysqld.exe" --remove MySQL80

echo.
echo Done. Auto-start removed. Services are stopped.
echo (Data in D:\mysql-8.0.46-winx64\data is NOT deleted.)
echo.
pause
