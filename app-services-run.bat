@echo off
chcp 65001 >nul
rem 后端 + 前端启动器（由任务计划程序在登录时调用）
rem 确保使用已验证可用的 node/npm（避免系统 PATH 差异）
set "NODE_BIN=C:\Users\x1420\.workbuddy\binaries\node\versions\22.23.4-6"
set "PATH=%NODE_BIN%;%PATH%"

rem 后端
cd /d "C:\Users\x1420\WorkBuddy\2026-12-09-12-39-54\web-dev\backend"
start "WenrenhuaBackend" /MIN cmd /c "node src/server.js >> server.log 2>&1"

rem 前端
cd /d "C:\Users\x1420\WorkBuddy\2026-12-09-12-39-54\web-dev\frontend"
start "WenrenhuaFrontend" /MIN cmd /c "npm run dev >> dev.log 2>&1"
