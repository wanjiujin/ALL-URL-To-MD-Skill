@echo off
chcp 65001 >nul
title Webpage to PDF - Build

cd /d "%~dp0"

echo Building application...
echo.

call npm run build:win

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Build failed
    pause
    exit /b 1
)

echo.
echo ========================================
echo  SUCCESS!
echo ========================================
echo.

if exist dist (
    echo Output files:
    dir /b dist\*.exe
    echo.
    explorer dist
)

pause
