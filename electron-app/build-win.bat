@echo off
chcp 65001 >nul
echo ========================================
echo   网页转PDF助手 - Windows打包脚本
echo ========================================
echo.

echo [1/3] 检查Node.js...
node -v >nul 2>&1
if errorlevel 1 (
    echo 错误: 未安装Node.js，请先安装Node.js
    pause
    exit /b 1
)

echo [2/3] 安装依赖...
call npm install
if errorlevel 1 (
    echo 错误: 依赖安装失败
    pause
    exit /b 1
)

echo [3/3] 开始打包...
call npm run build:win
if errorlevel 1 (
    echo 错误: 打包失败
    pause
    exit /b 1
)

echo.
echo ========================================
echo   打包完成！
echo   输出目录: dist/
echo ========================================
pause
