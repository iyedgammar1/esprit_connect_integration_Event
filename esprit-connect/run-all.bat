@echo off
REM Launches all services in separate windows.
REM Order: MySQL first, then backends, then frontends.

cd /d "%~dp0"

echo Starting MySQL...
start "MySQL" cmd /k "%~dp0run-mysql.bat"
timeout /t 5 /nobreak >nul

echo Starting backends...
start "Auth Backend (8081)"        cmd /k "%~dp0run-auth-backend.bat"
start "Social Backend (8082)"      cmd /k "%~dp0run-social-backend.bat"
start "Monitoring Backend (8083)"  cmd /k "%~dp0run-monitoring-backend.bat"
start "Resources Backend (8090)"   cmd /k "%~dp0run-resources-backend.bat"
start "Events Backend (8088)"      cmd /k "%~dp0run-events-backend.bat"
timeout /t 10 /nobreak >nul

echo Starting frontends...
start "Auth Frontend (4200)"       cmd /k "%~dp0run-auth-frontend.bat"
start "Social Frontend (4201)"     cmd /k "%~dp0run-social-frontend.bat"
start "Monitoring Frontend (4202)" cmd /k "%~dp0run-monitoring-frontend.bat"
start "Resources Frontend (4203)"  cmd /k "%~dp0run-resources-frontend.bat"
start "Events Frontend (4204)"     cmd /k "%~dp0run-events-frontend.bat"

echo.
echo All services launched in separate windows.
echo   Auth        : http://localhost:4200
echo   Social      : http://localhost:4201
echo   Monitoring  : http://localhost:4202
echo   Resources   : http://localhost:4203
echo   Events      : http://localhost:4204
echo.
echo To stop everything, close each window or run stop-all.bat
pause
