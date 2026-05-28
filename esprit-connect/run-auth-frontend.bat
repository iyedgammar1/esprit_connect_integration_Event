@echo off
set AUTH_SRC=%~dp0auth\frontend
if not exist "%AUTH_SRC%\package.json" (
  echo [AUTH FRONTEND] ERROR: source not found at:
  echo   %AUTH_SRC%
  pause
  exit /b 1
)
cd /d "%AUTH_SRC%"
if not exist "node_modules" (
  echo [AUTH FRONTEND] Installing npm dependencies...
  "C:\Program Files\nodejs\npm.cmd" install
)
echo [AUTH FRONTEND] Angular dev server on port 4200...
"C:\Program Files\nodejs\npm.cmd" run start -- --port 4200
pause
