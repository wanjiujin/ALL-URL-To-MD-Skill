# ALL URL To MD Skill

将网页链接批量转换为PDF或Markdown格式的桌面应用。支持微信公众号、知乎、任意网页。

## 功能特性

- **多平台支持**: 微信公众号、知乎、简书、任意网页
- **批量转换**: 一次处理多个链接
- **双格式输出**: PDF（矢量图）或 Markdown
- **反爬适配**: 自动绕过常见反爬检测
- **图片处理**: 自动处理懒加载图片
- **桌面应用**: 基于Electron的跨平台桌面应用

## 快速开始

### 方式一：使用已打包的应用

在 `electron-app/dist/win-unpacked/` 目录下运行 `WebpageToPDF.exe`

### 方式二：从源码构建

```bash
cd electron-app

# 安装依赖
npm install --legacy-peer-deps

# 打包应用
npm run build:win

# 开发模式运行
npm start
```

## 项目结构

```
ALL-URL-To-MD-Skill/
├── electron-app/           # Electron桌面应用
│   ├── main/               # 主进程代码
│   │   ├── index.js        # 应用入口
│   │   ├── converter.js    # 转换引擎
│   │   └── ipc.js          # 进程通信
│   ├── renderer/           # 界面
│   │   ├── index.html      # 页面结构
│   │   ├── styles.css      # 样式
│   │   └── app.js          # 逻辑
│   ├── preload/            # 预加载脚本
│   ├── scripts/            # 构建脚本
│   ├── dist/               # 打包输出
│   └── package.json        # 项目配置
├── extension/              # Chrome插件（可选）
├── server/                 # 后端服务（可选）
└── output/                 # 输出目录
```

## 使用方法

1. 打开应用
2. 在输入框粘贴URL（每行一个）
3. 选择输出格式：PDF 或 Markdown
4. 点击"开始转换"
5. 文件自动保存到 `Documents/webpage-to-pdf/`

## 输出位置

- Windows: `C:\Users\<用户名>\Documents\webpage-to-pdf\`
- macOS: `~/Documents/webpage-to-pdf/`
- Linux: `~/Documents/webpage-to-pdf/`

## 技术栈

- **Electron**: 跨平台桌面应用框架
- **Puppeteer**: 无头浏览器渲染
- **puppeteer-extra-plugin-stealth**: 反检测插件
- **Turndown**: HTML转Markdown
- **electron-builder**: 打包工具

## 作为Skill使用

本项目的skill版本位于：
```
C:\Users\<用户名>\AppData\Roaming\qianfan-desktop-app\qianfan_desk_xdg\<id>\data\skills\user\url-to-md\
```

在DuMate中使用：
- 输入"将这个网页转换为PDF"
- 输入"批量转换这些链接为Markdown"

## 许可证

MIT License
