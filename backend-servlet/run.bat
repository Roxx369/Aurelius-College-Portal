@echo off
setlocal

where mvn >nul 2>nul
if %errorlevel%==0 (
  set "MVN=mvn"
) else if exist "%USERPROFILE%\.maven\maven-3.10.0-rc-1\bin\mvn.cmd" (
  set "MVN=%USERPROFILE%\.maven\maven-3.10.0-rc-1\bin\mvn.cmd"
) else (
  echo Maven was not found. Install Maven or add it to PATH.
  exit /b 1
)

call "%MVN%" -f "%~dp0pom.xml" clean package
if errorlevel 1 exit /b %errorlevel%

pushd "%~dp0"
java -Dportal.frontend.dir="%~dp0.." -jar "%~dp0target\aurelius-servlet-portal-1.0.0.jar"
set "EXIT_CODE=%errorlevel%"
popd
exit /b %EXIT_CODE%
