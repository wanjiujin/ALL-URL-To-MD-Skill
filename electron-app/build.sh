#!/bin/bash
echo "========================================"
echo "  网页转PDF助手 - 打包脚本"
echo "========================================"
echo

# 检查Node.js
if ! command -v node &> /dev/null; then
    echo "错误: 未安装Node.js，请先安装Node.js"
    exit 1
fi

echo "[1/3] 检查Node.js版本..."
node -v

echo "[2/3] 安装依赖..."
npm install
if [ $? -ne 0 ]; then
    echo "错误: 依赖安装失败"
    exit 1
fi

echo "[3/3] 开始打包..."
if [[ "$OSTYPE" == "darwin"* ]]; then
    npm run build:mac
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    npm run build:linux
else
    npm run build:win
fi

if [ $? -ne 0 ]; then
    echo "错误: 打包失败"
    exit 1
fi

echo
echo "========================================"
echo "  打包完成！"
echo "  输出目录: dist/"
echo "========================================"
