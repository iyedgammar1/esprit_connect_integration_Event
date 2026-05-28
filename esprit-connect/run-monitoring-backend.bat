@echo off
set JAVA_HOME=C:\Program Files\JetBrains\IntelliJ IDEA 2026.1\jbr
set MAVEN_HOME=C:\Program Files\JetBrains\IntelliJ IDEA 2026.1\plugins\maven\lib\maven3
set PATH=%JAVA_HOME%\bin;%MAVEN_HOME%\bin;%PATH%
cd /d "%~dp0esprit-connect-monitoring\backend"
echo [MONITORING BACKEND] Spring Boot on port 8083...
mvn.cmd spring-boot:run
pause
