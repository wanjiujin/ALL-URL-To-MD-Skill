// main/ipc.js - IPC通信处理

const { shell } = require('electron');
const fs = require('fs');
const path = require('path');

function setupIpcHandlers(ipcMain, converter, store, dialog, mainWindow) {

  // 获取设置
  ipcMain.handle('get-settings', () => {
    return {
      outputDir: store.get('outputDir'),
      concurrent: store.get('concurrent'),
      waitForImages: store.get('waitForImages'),
      wechatMode: store.get('wechatMode')
    };
  });

  // 保存设置
  ipcMain.handle('save-settings', (event, settings) => {
    Object.keys(settings).forEach(key => {
      store.set(key, settings[key]);
    });

    // 确保输出目录存在
    if (settings.outputDir && !fs.existsSync(settings.outputDir)) {
      fs.mkdirSync(settings.outputDir, { recursive: true });
    }

    return { success: true };
  });

  // 选择输出目录
  ipcMain.handle('select-output-dir', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory', 'createDirectory'],
      defaultPath: store.get('outputDir')
    });

    if (!result.canceled && result.filePaths.length > 0) {
      const selectedPath = result.filePaths[0];
      store.set('outputDir', selectedPath);
      return selectedPath;
    }

    return null;
  });

  // 转换单个URL
  ipcMain.handle('convert-url', async (event, { url, format, options }) => {
    const onProgress = (progress) => {
      event.sender.send('convert-progress', progress);
    };

    return await converter.convertUrl(url, format, options, onProgress);
  });

  // 批量转换
  ipcMain.handle('convert-batch', async (event, { urls, format, options }) => {
    const onProgress = (progress) => {
      event.sender.send('convert-progress', progress);
    };

    return await converter.convertBatch(urls, format, options, onProgress);
  });

  // 打开输出目录
  ipcMain.handle('open-output-dir', () => {
    const outputDir = store.get('outputDir');
    if (fs.existsSync(outputDir)) {
      shell.openPath(outputDir);
    }
  });

  // 打开文件
  ipcMain.handle('open-file', (event, filePath) => {
    if (fs.existsSync(filePath)) {
      shell.openPath(filePath);
    }
  });

  // 获取文件列表
  ipcMain.handle('get-files', () => {
    const outputDir = store.get('outputDir');
    if (!fs.existsSync(outputDir)) {
      return [];
    }

    const files = fs.readdirSync(outputDir)
      .filter(name => name.endsWith('.pdf') || name.endsWith('.md'))
      .map(name => {
        const filePath = path.join(outputDir, name);
        const stats = fs.statSync(filePath);
        return {
          name,
          path: filePath,
          size: stats.size,
          created: stats.birthtime,
          modified: stats.mtime
        };
      })
      .sort((a, b) => b.created - a.created);

    return files;
  });

  // 删除文件
  ipcMain.handle('delete-file', (event, filePath) => {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return { success: true };
    }
    return { success: false };
  });

  // 关闭浏览器
  ipcMain.handle('close-browser', async () => {
    await converter.closeBrowser();
    return { success: true };
  });
}

module.exports = { setupIpcHandlers };
