@echo off
setlocal

cd /d "%~dp0"

set "PORT=8000"
set "URL=http://localhost:%PORT%"

where python >nul 2>&1
if %errorlevel%==0 (
    set "SERVER=python"
    goto :run
)

where py >nul 2>&1
if %errorlevel%==0 (
    set "SERVER=py"
    goto :run
)

where node >nul 2>&1
if %errorlevel%==0 (
    set "SERVER=node"
    goto :run_node
)

where php >nul 2>&1
if %errorlevel%==0 (
    set "SERVER=php"
    goto :run_php
)

echo No supported server runtime found. Please install Python, Node.js, or PHP.
pause
exit /b 1

:run
start "" cmd /c "timeout /t 2 >nul & start \"\" %URL%"
%SERVER% -m http.server %PORT%
goto :end

:run_node
start "" cmd /c "timeout /t 3 >nul & start \"\" %URL%"
npx --yes http-server -p %PORT%
goto :end

:run_php
start "" cmd /c "timeout /t 2 >nul & start \"\" %URL%"
php -S localhost:%PORT%
goto :end

:end
echo Server stopped.
pause
