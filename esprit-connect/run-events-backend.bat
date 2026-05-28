@echo off
cd /d "%~dp0events\backend"
echo [EVENTS BACKEND] Spring Boot on port 8088...
call "%~dp0resources\backend\mvnw.cmd" -f "%~dp0events\backend\pom.xml" spring-boot:run
pause
