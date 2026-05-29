@echo off
chcp 65001 >nul
title Build EXE

cd /d "%~dp0"

set PATH=D:\NodeJS;%PATH%

echo.
echo ========================================
echo  Build EXE
echo ========================================
echo.

node -v
if %errorlevel% neq 0 (
    echo ERROR: Node.js not found
    pause
    exit /b 1
)

echo.
echo Installing...
call npm install --legacy-peer-deps --force

echo.
echo Building...
call npm run build:win

echo.
if exist dist (
    dir /b dist\*.exe
    explorer dist
)

echo.
pause
