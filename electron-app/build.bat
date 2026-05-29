@echo off
setlocal enabledelayedexpansion

cd /d "%~dp0"

echo.
echo  ========================================
echo   Webpage to PDF - Build Tool
echo  ========================================
echo.

echo [1/4] Checking Node.js...
where node >nul 2>&1
if !errorlevel! neq 0 (
    echo [ERROR] Node.js not found
    echo.
    echo Please install Node.js from: https://nodejs.org/
    echo Download the LTS version recommended
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node -v 2^>^&1') do set NODE_VER=%%i
echo       Node.js !NODE_VER! found

echo [2/4] Cleaning old dependencies...
if exist "node_modules" (
    echo       Removing old node_modules...
    rmdir /s /q "node_modules" 2>nul
)
if exist "package-lock.json" (
    del /f /q "package-lock.json" 2>nul
)

echo [3/4] Installing dependencies...
echo       This may take a few minutes...
echo.

call npm install --legacy-peer-deps
if !errorlevel! neq 0 (
    echo.
    echo [ERROR] Failed to install dependencies
    echo.
    echo Try:
    echo 1. Check your network connection
    echo 2. Run as Administrator
    echo 3. Run: npm cache clean --force
    pause
    exit /b 1
)

echo.
echo       Dependencies installed

echo [4/4] Building application...
echo       Please wait...
echo.

call npm run build:win
if !errorlevel! neq 0 (
    echo.
    echo ========================================
    echo  [ERROR] Build failed
    echo ========================================
    echo.
    echo Troubleshooting:
    echo 1. Make sure Node.js version >= 16
    echo 2. Check network connection
    echo 3. Disable antivirus temporarily
    echo 4. Run as Administrator
    pause
    exit /b 1
)

echo.
echo ========================================
echo  [SUCCESS] Build completed!
echo ========================================
echo.
echo Output: !cd!\dist\
echo.

if exist "dist" (
    explorer dist
)

pause
