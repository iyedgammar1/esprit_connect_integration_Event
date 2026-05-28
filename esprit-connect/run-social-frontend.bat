@echo off
cd /d "%~dp0social\frontend"
echo [SOCIAL FRONTEND] Angular dev server on port 4201...
"C:\Program Files\nodejs\npm.cmd" run start -- --port 4201
pause
