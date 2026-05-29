@echo off

cd /d "%~dp0"

echo.
echo Starting Webpage to PDF App...
echo.

if not exist "node_modules" (
    echo First run, installing dependencies...
    call npm install --legacy-peer-deps
    if !errorlevel! neq 0 (
        echo [ERROR] Installation failed
        echo Please run build.bat first
        pause
        exit /b 1
    )
)

start "" npm start

timeout /t 2 >nul
