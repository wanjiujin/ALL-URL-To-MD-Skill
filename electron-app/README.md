# 网页转PDF助手 - 桌面版

一个基于Electron的桌面应用，支持批量将网页和微信公众号文章转换为PDF或Markdown格式。

## 功能特性

**核心功能**
- 批量转换网页链接
- 支持PDF和Markdown两种输出格式
- 自动处理图片懒加载
- 微信公众号文章特殊适配

**界面特性**
- 现代化桌面UI设计
- 实时转换进度显示
- 历史记录管理
- 可配置输出选项

**技术特性**
- 基于Puppeteer的无头浏览器渲染
- 自动绕过常见反爬检测
- 矢量PDF输出，清晰不失真

## 快速开始

### 方式一：直接使用（推荐）

1. 下载 `dist/` 目录下的安装包
   - Windows: `网页转PDF助手 Setup 1.0.0.exe` 或便携版
   - macOS: `网页转PDF助手-1.0.0.dmg`
   - Linux: `网页转PDF助手-1.0.0.AppImage`

2. 安装并运行应用

### 方式二：从源码构建

#### 前置要求
- Node.js 16+
- npm 或 yarn

#### 构建步骤

**Windows:**
```bash
# 双击运行
build-win.bat

# 或命令行执行
cd electron-app
npm install
npm run build:win
```

**macOS/Linux:**
```bash
chmod +x build.sh
./build.sh

# 或手动执行
cd electron-app
npm install
npm run build:mac   # macOS
npm run build:linux # Linux
```

## 使用方法

### 1. 转换网页

1. 打开应用，默认在"转换"页面
2. 在输入框中粘贴URL（每行一个）
   - 支持任意网页链接
   - 支持微信公众号文章
   - 支持知乎、简书等平台
3. 选择输出格式（PDF或Markdown）
4. 点击"开始转换"
5. 转换完成后自动保存到输出目录

### 2. 查看历史

1. 点击左侧"历史记录"
2. 查看所有已转换的文件
3. 点击"打开"查看文件
4. 点击"删除"移除不需要的文件

### 3. 配置设置

1. 点击左侧"设置"
2. 配置输出目录
3. 设置并发数量（影响转换速度）
4. 配置默认选项
5. 点击"保存设置"

## 项目结构

```
electron-app/
├── main/              # 主进程
│   ├── index.js       # 入口文件
│   ├── converter.js   # 转换引擎
│   └── ipc.js         # IPC通信
├── renderer/          # 渲染进程
│   ├── index.html     # 页面结构
│   ├── styles.css     # 样式
│   └── app.js         # 逻辑
├── preload/           # 预加载脚本
│   └── index.js       # 安全桥接
├── assets/            # 资源文件
├── dist/              # 打包输出
├── package.json       # 项目配置
├── build-win.bat      # Windows打包脚本
└── build.sh           # Unix打包脚本
```

## 开发调试

```bash
cd electron-app
npm install
npm start          # 正常启动
npm run dev        # 开发模式（打开DevTools）
```

## 打包说明

### Windows
- 输出: NSIS安装包 + 便携版
- 位置: `dist/网页转PDF助手 Setup 1.0.0.exe`
- 便携版: `dist/网页转PDF助手 1.0.0.exe`

### macOS
- 输出: DMG镜像
- 位置: `dist/网页转PDF助手-1.0.0.dmg`

### Linux
- 输出: AppImage
- 位置: `dist/网页转PDF助手-1.0.0.AppImage`

## 注意事项

1. **首次运行**：可能需要较长时间初始化Puppeteer
2. **微信文章**：部分文章可能需要登录，建议先在浏览器中登录
3. **反爬限制**：某些网站可能有反爬措施，转换可能失败
4. **并发数量**：并发越高速度越快，但对目标网站压力越大

## 技术栈

- **Electron** - 跨平台桌面应用框架
- **Puppeteer** - 无头浏览器
- **puppeteer-extra** - 反检测插件
- **Turndown** - HTML转Markdown
- **electron-store** - 本地存储
- **electron-builder** - 打包工具

## 许可证

MIT License

## 常见问题

**Q: 打包后的应用太大？**
A: Electron应用通常较大（约150MB），这是正常的。包含了完整的Chromium浏览器。

**Q: 转换速度慢？**
A: 可以在设置中增加并发数量，但注意不要对目标网站造成过大压力。

**Q: 某些网站转换失败？**
A: 可能是网站有反爬措施，尝试启用"微信模式"或降低并发数。

**Q: PDF中图片不显示？**
A: 确保启用了"等待图片加载"选项。
