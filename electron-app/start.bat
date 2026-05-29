@echo off
chcp 65001 >nul
title Webpage to PDF

cd /d "%~dp0"
set PATH=D:\NodeJS;%PATH%

echo Starting application...
echo.

npm start

pause
