@echo off
setlocal enabledelayedexpansion

cd /d "%~dp0"

echo.
echo  ========================================
echo   Webpage to PDF - Auto Setup
echo  ========================================
echo.

:: Check Node.js
echo [1/3] Checking Node.js...
node -v >nul 2>&1
if !errorlevel! equ 0 (
    for /f "tokens=*" %%i in ('node -v') do set NODE_VER=%%i
    echo       Node.js !NODE_VER! found
    goto :install_deps
)

:: Node.js not found, install it
echo       Node.js not found
echo.
echo       Downloading Node.js installer...
echo       Please wait...

:: Download Node.js LTS
set NODE_URL=https://nodejs.org/dist/v20.11.0/node-v20.11.0-x64.msi
set NODE_MSI=%TEMP%\nodejs-installer.msi

powershell -Command "& {[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri '!NODE_URL!' -OutFile '!NODE_MSI!' -UseBasicParsing}"

if not exist "!NODE_MSI!" (
    echo.
    echo [ERROR] Failed to download Node.js
    echo.
    echo Please install manually:
    echo https://nodejs.org/
    pause
    exit /b 1
)

echo.
echo       Installing Node.js...
echo       Click Yes if prompted for permission...

:: Install Node.js silently
msiexec /i "!NODE_MSI!" /qn /norestart

:: Wait for installation
timeout /t 10 /nobreak >nul

:: Refresh environment
call :refresh_env

:: Verify installation
node -v >nul 2>&1
if !errorlevel! neq 0 (
    echo.
    echo [ERROR] Node.js installation failed
    echo Please restart your computer and run this script again
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node -v') do set NODE_VER=%%i
echo       Node.js !NODE_VER! installed successfully!

:: Clean up
del "!NODE_MSI!" 2>nul

:install_deps
echo.
echo [2/3] Installing dependencies...

if exist "node_modules" (
    echo       Cleaning old dependencies...
    rmdir /s /q "node_modules" 2>nul
)
if exist "package-lock.json" (
    del /f /q "package-lock.json" 2>nul
)

echo       Installing... (this may take a few minutes)
echo.

call npm install --legacy-peer-deps
if !errorlevel! neq 0 (
    echo.
    echo [ERROR] Failed to install dependencies
    echo Try: npm cache clean --force
    pause
    exit /b 1
)

echo       Dependencies installed!

:build_app
echo.
echo [3/3] Building application...
echo.

call npm run build:win
if !errorlevel! neq 0 (
    echo.
    echo ========================================
    echo  [ERROR] Build failed
    echo ========================================
    pause
    exit /b 1
)

echo.
echo ========================================
echo  SUCCESS! Build completed!
echo ========================================
echo.
echo Output folder: %cd%\dist
echo.

if exist "dist" explorer dist

pause
exit /b 0

:refresh_env
:: Refresh environment variables
for /f "tokens=2*" %%a in ('reg query "HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Environment" /v Path 2^>nul') do set "SYS_PATH=%%b"
for /f "tokens=2*" %%a in ('reg query "HKCU\Environment" /v Path 2^>nul') do set "USR_PATH=%%b"
set "PATH=%SYS_PATH%;%USR_PATH%"
exit /b 0
