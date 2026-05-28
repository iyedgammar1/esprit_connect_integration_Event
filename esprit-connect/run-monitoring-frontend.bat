@echo off
cd /d "%~dp0esprit-connect-monitoring\frontend"
echo [MONITORING FRONTEND] Angular dev server on port 4202...
"C:\Program Files\nodejs\npm.cmd" run start -- --port 4202
pause
