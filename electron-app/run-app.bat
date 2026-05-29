@echo off
chcp 65001 >nul
title Webpage to PDF - Run

cd /d "%~dp0"

echo Starting application...
echo.

if not exist "node_modules" (
    echo Dependencies not found. Run auto-build.bat first.
    pause
    exit /b 1
)

npm start

pause
