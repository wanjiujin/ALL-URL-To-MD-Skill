@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul
title Webpage to PDF - Auto Build

cd /d "%~dp0"

:: 设置Node.js路径
set "NODE_PATH=D:\NodeJS"
set "PATH=%NODE_PATH%;%PATH%"

echo.
echo  ================================================================
echo   Webpage to PDF - Auto Build
echo  ================================================================
echo.

:: 验证Node.js
echo [1/5] Checking Node.js at D:\NodeJS...
if not exist "D:\NodeJS\node.exe" (
    echo [ERROR] Node.js not found at D:\NodeJS
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('node -v') do echo Node.js %%i
echo.

:: 清理
echo [2/5] Cleaning old files...
if exist node_modules rmdir /s /q node_modules 2>nul
if exist package-lock.json del package-lock.json 2>nul
if exist dist rmdir /s /q dist 2>nul
echo Done.
echo.

:: 配置镜像
echo [3/5] Configuring China mirror...
npm config set registry https://registry.npmmirror.com
echo Done.
echo.

:: 安装依赖
echo [4/5] Installing dependencies...
echo This takes 5-10 minutes, please wait...
echo.

set PUPPETEER_DOWNLOAD_BASE_URL=https://cdn.npmmirror.com/binaries/chrome-for-testing

call npm install --legacy-peer-deps

if !errorlevel! neq 0 (
    echo.
    echo [WARNING] Retrying with force...
    call npm install --legacy-peer-deps --force
)

if !errorlevel! neq 0 (
    echo.
    echo [ERROR] Install failed
    pause
    exit /b 1
)

echo.
echo Dependencies installed!
echo.

:: 打包
echo [5/5] Building application...
echo Please wait...
echo.

call npm run build:win

if !errorlevel! neq 0 (
    echo.
    echo [ERROR] Build failed
    pause
    exit /b 1
)

echo.
echo  ================================================================
echo   BUILD SUCCESSFUL!
echo  ================================================================
echo.
echo Output files in dist folder:
echo.

if exist dist (
    dir /b dist\*.exe
    echo.
    explorer dist
)

echo.
pause
