@echo off
setlocal enabledelayedexpansion

cd /d "%~dp0"

echo.
echo  ========================================
echo   Webpage to PDF - Build (China Mirror)
echo  ========================================
echo.

:: Check Node.js
echo [1/4] Checking Node.js...
node -v >nul 2>&1
if !errorlevel! neq 0 (
    echo [ERROR] Node.js not found
    echo Please install from: https://nodejs.org/
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('node -v') do echo       Node.js %%i found

:: Configure npm mirror (China)
echo.
echo [2/4] Configuring npm mirror...
npm config set registry https://registry.npmmirror.com
npm config set puppeteer_download_host https://cdn.npmmirror.com/binaries/chrome-for-testing
echo       Using China mirror for faster download

:: Clean cache
echo.
echo [3/4] Cleaning npm cache...
call npm cache clean --force

:: Clean old files
if exist "node_modules" (
    echo       Removing old node_modules...
    rmdir /s /q "node_modules" 2>nul
)
if exist "package-lock.json" (
    del /f /q "package-lock.json" 2>nul
)

:: Install dependencies
echo.
echo [4/4] Installing dependencies...
echo       This may take 5-10 minutes...
echo       Please wait patiently...
echo.

call npm install --legacy-peer-deps --loglevel=error
if !errorlevel! neq 0 (
    echo.
    echo [ERROR] Installation failed
    echo.
    echo Trying alternative method...
    call npm install --legacy-peer-deps --force
    if !errorlevel! neq 0 (
        echo.
        echo [ERROR] Still failed
        echo Please check your network connection
        pause
        exit /b 1
    )
)

echo.
echo       Dependencies installed!
echo.

:: Build
echo Building application...
call npm run build:win
if !errorlevel! neq 0 (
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
echo Output: %cd%\dist
echo.

if exist "dist" explorer dist

pause
