// preload/index.js - 预加载脚本（安全桥接）

const { contextBridge, ipcRenderer } = require('electron');

// 暴露安全的API给渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
  // 设置
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  selectOutputDir: () => ipcRenderer.invoke('select-output-dir'),

  // 转换
  convertUrl: (url, format, options) => 
    ipcRenderer.invoke('convert-url', { url, format, options }),
  convertBatch: (urls, format, options) => 
    ipcRenderer.invoke('convert-batch', { urls, format, options }),

  // 进度监听
  onConvertProgress: (callback) => {
    ipcRenderer.on('convert-progress', (event, progress) => callback(progress));
  },
  removeConvertProgressListener: () => {
    ipcRenderer.removeAllListeners('convert-progress');
  },

  // 文件操作
  openOutputDir: () => ipcRenderer.invoke('open-output-dir'),
  openFile: (filePath) => ipcRenderer.invoke('open-file', filePath),
  getFiles: () => ipcRenderer.invoke('get-files'),
  deleteFile: (filePath) => ipcRenderer.invoke('delete-file', filePath),

  // 浏览器
  closeBrowser: () => ipcRenderer.invoke('close-browser')
});
