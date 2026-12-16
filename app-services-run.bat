@echo off
chcp 65001 >nul
rem 后端 + 前端一次性启动器（手动双击用）
rem 自动守护请用 setup-autostart.bat（开机自启+掉线自动拉起）
set "ROOT=%~dp0"
set "NODE_BIN=C:\Users\x1420\.workbuddy\binaries\node\versions\22.23.4-6"
set "PATH=%NODE_BIN%;%PATH%"

rem 后端
cd /d "%ROOT%backend"
start "WenrenhuaBackend" /MIN cmd /c "node src/server.js >> server.log 2>&1"

rem 前端
cd /d "%ROOT%frontend"
start "WenrenhuaFrontend" /MIN cmd /c "npm run dev >> dev.log 2>&1"

echo Started backend (8080) and frontend (5173) from %ROOT%
