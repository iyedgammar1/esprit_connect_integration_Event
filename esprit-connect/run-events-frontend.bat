@echo off
cd /d "%~dp0events\frontend"
echo [EVENTS FRONTEND] Angular dev server on port 4204...
"D:\download\npm.cmd" run start -- --host 127.0.0.1 --port 4204
pause
