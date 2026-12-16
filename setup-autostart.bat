@echo off
chcp 65001 >nul
title Wenrenhua Studio - One-time Service Setup (Admin Required)

echo ============================================================
echo   Wenrenhua Studio - Setup Auto Start
echo   (Right-click -^> Run as administrator, ONCE)
echo ============================================================
echo.

net session >nul 2>&1
if %errorlevel% neq 0 (
  echo [ERROR] Administrator privileges required.
  echo Right-click this file -^> "Run as administrator".
  echo.
  pause
  exit /b 1
)

set "ROOT=%~dp0"

echo [1/4] Stopping old temp processes on 3306/8080/5173...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8080" ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173" ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1

echo [2/4] Registering MySQL as Windows service MySQL80...
"D:\mysql-8.0.46-winx64\bin\mysqld.exe" --install MySQL80 --defaults-file="D:\mysql-8.0.46-winx64\my.ini" >nul 2>&1
if %errorlevel% neq 0 echo   (service may already exist - that's OK)

echo [3/4] Starting MySQL80 service...
net start MySQL80 >nul 2>&1

echo [4/4] Creating logon task -^> guard script at this project...
schtasks /Create /TN "WenrenhuaServices" /TR "\"%ROOT%guard-services.bat\"" /SC ONLOGON /RL HIGHEST /F

echo.
echo Starting guard now...
schtasks /Run /TN "WenrenhuaServices"

echo.
echo ============================================================
echo   Done! From now on:
echo   - MySQL starts at boot (Windows service)
echo   - Guard starts at logon and auto-restarts any service that drops
echo.
echo   Frontend: http://127.0.0.1:5173
echo   Backend : http://127.0.0.1:8080
echo.
echo   Project: %ROOT%
echo ============================================================
echo.
echo To REMOVE auto-start later, run uninstall-autostart.bat as admin.
echo.
pause
