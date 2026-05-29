@echo off
chcp 65001 >nul
title Debug

cd /d "%~dp0"
set PATH=D:\NodeJS;%PATH%

echo Running application...
echo.

cd dist\win-unpacked
WebpageToPDF.exe

echo.
echo Exit code: %errorlevel%
echo.
pause
