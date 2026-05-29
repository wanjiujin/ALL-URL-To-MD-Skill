@echo off
chcp 65001 >nul
title Full Rebuild

cd /d "%~dp0"
set PATH=D:\NodeJS;%PATH%

echo.
echo ========================================
echo  Full Rebuild
echo ========================================
echo.

echo [1/3] Cleaning...
if exist dist rmdir /s /q dist
echo Done.
echo.

echo [2/3] Building...
call npm run build:win
if %errorlevel% neq 0 (
    echo Build failed
    pause
    exit /b 1
)
echo.

echo [3/3] Testing...
cd dist\win-unpacked
WebpageToPDF.exe

echo.
pause
