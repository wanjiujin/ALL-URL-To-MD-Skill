@echo off
chcp 65001 >nul
title Rebuild

cd /d "%~dp0"
set PATH=D:\NodeJS;%PATH%

echo Building...
call npm run build:win

echo.
if exist dist (
    dir /b dist\*.exe
    explorer dist
)

pause
