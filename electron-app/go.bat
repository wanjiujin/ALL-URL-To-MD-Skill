@echo off
chcp 65001 >nul
title Webpage to PDF Build

cd /d "%~dp0"

echo.
echo ========================================
echo  Webpage to PDF - Build
echo ========================================
echo.

:: Check Node.js
node -v >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found
    echo Please install from: https://nodejs.org/
    goto :end
)

echo [1/4] Setting mirrors...
npm config set registry https://registry.npmmirror.com

echo [2/4] Cleaning...
if exist node_modules rmdir /s /q node_modules
if exist package-lock.json del package-lock.json
npm cache clean --force

echo [3/4] Installing dependencies...
echo Please wait...
echo.
npm install --legacy-peer-deps

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Install failed
    goto :end
)

echo.
echo [4/4] Building...
npm run build:win

if %errorlevel% neq 0 (
    echo [ERROR] Build failed
    goto :end
)

echo.
echo ========================================
echo  SUCCESS! Check dist folder
echo ========================================
if exist dist explorer dist

:end
echo.
echo Press any key to close...
pause >nul
