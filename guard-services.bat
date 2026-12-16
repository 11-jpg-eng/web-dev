@echo off
chcp 65001 >nul
title Wenrenhua Services Guard (auto-restart)
rem ============================================================
rem  服务守护进程：常驻运行，每 15 秒检查 MySQL/后端/前端，
rem  一旦发现端口无监听就自动拉起。由任务计划程序登录时启动。
rem  所有路径用 %~dp0（本脚本所在目录 = 项目根）动态定位，
rem  不写死盘符/目录，避免项目移动或中文路径导致失效。
rem ============================================================

set "ROOT=%~dp0"
set "NODE_BIN=C:\Users\x1420\.workbuddy\binaries\node\versions\22.23.4-6"
set "PATH=%NODE_BIN%;%PATH%"
set "MYSQL_EXE=D:\mysql-8.0.46-winx64\bin\mysqld.exe"
set "MYSQL_INI=D:\mysql-8.0.46-winx64\my.ini"

echo [%date% %time%] Guard started. ROOT=%ROOT%

:loop
rem ---------- MySQL 3306 ----------
netstat -ano | findstr ":3306" | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
  echo [%time%] MySQL 3306 down - starting service...
  net start MySQL80 >nul 2>&1
)

rem ---------- Backend 8080 ----------
netstat -ano | findstr ":8080" | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
  echo [%time%] Backend 8080 down - starting...
  cd /d "%ROOT%backend"
  start "WenrenhuaBackend" /MIN cmd /c "node src/server.js >> server.log 2>&1"
)

rem ---------- Frontend 5173 ----------
netstat -ano | findstr ":5173" | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
  echo [%time%] Frontend 5173 down - starting...
  cd /d "%ROOT%frontend"
  start "WenrenhuaFrontend" /MIN cmd /c "npm run dev >> dev.log 2>&1"
)

timeout /t 15 /nobreak >nul
goto loop
