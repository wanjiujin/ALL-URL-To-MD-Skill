@echo off
chcp 65001 >nul
title Kill and Rebuild

cd /d "%~dp0"
set PATH=D:\NodeJS;%PATH%

echo.
echo ========================================
echo  Kill processes and Rebuild
echo ========================================
echo.

echo [1/4] Killing processes...
taskkill /f /im WebpageToPDF.exe 2>nul
taskkill /f /im electron.exe 2>nul
timeout /t 2 /nobreak >nul
echo Done.
echo.

echo [2/4] Deleting dist folder...
if exist dist (
    rmdir /s /q dist 2>nul
    if exist dist (
        echo Trying again...
        timeout /t 2 /nobreak >nul
        rmdir /s /q dist
    )
)
echo Done.
echo.

echo [3/4] Building...
call npm run build:win
if %errorlevel% neq 0 (
    echo Build failed
    pause
    exit /b 1
)
echo.

echo [4/4] Done. Running...
cd dist\win-unpacked
WebpageToPDF.exe

pause
