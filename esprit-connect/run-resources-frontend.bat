@echo off
cd /d "%~dp0resources\frontend"
echo [RESOURCES FRONTEND] Angular dev server on port 4203...
"C:\Program Files\nodejs\npm.cmd" run start -- --port 4203
pause
