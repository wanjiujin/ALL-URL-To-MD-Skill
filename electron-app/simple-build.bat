@echo off
chcp 65001 >nul

echo Step 1: Check Node.js
node -v
if %errorlevel% neq 0 (
    echo Please install Node.js first: https://nodejs.org/
    pause
    exit /b 1
)

echo.
echo Step 2: Set mirror (China)
npm config set registry https://registry.npmmirror.com

echo.
echo Step 3: Clean
if exist node_modules rmdir /s /q node_modules
if exist package-lock.json del package-lock.json

echo.
echo Step 4: Install (this takes time, please wait...)
npm install --legacy-peer-deps

echo.
echo Done! Press any key to build...
pause

npm run build:win

echo.
echo Check the 'dist' folder for the exe file.
pause
