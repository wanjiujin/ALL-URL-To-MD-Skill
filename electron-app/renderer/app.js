// renderer/app.js - 渲染进程主逻辑

class App {
  constructor() {
    this.urls = [];
    this.settings = {};
    this.isConverting = false;

    this.init();
  }

  async init() {
    await this.loadSettings();
    this.bindEvents();
    this.setupProgressListener();
  }

  // 加载设置
  async loadSettings() {
    this.settings = await window.electronAPI.getSettings();
    this.updateSettingsUI();
  }

  // 更新设置UI
  updateSettingsUI() {
    document.getElementById('outputDirInput').value = this.settings.outputDir;
    document.getElementById('concurrentSelect').value = this.settings.concurrent;
    document.getElementById('defaultWaitImages').checked = this.settings.waitForImages;
    document.getElementById('defaultWechatMode').checked = this.settings.wechatMode;
  }

  // 绑定事件
  bindEvents() {
    // 导航切换
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        this.switchTab(item.dataset.tab);
      });
    });

    // URL输入
    document.getElementById('urlInput').addEventListener('input', (e) => {
      this.parseUrls(e.target.value);
    });

    // 按钮事件
    document.getElementById('pasteBtn').addEventListener('click', () => this.pasteFromClipboard());
    document.getElementById('clearBtn').addEventListener('click', () => this.clearUrls());
    document.getElementById('convertBtn').addEventListener('click', () => this.startConvert());
    document.getElementById('openOutputBtn').addEventListener('click', () => this.openOutputDir());
    document.getElementById('selectDirBtn').addEventListener('click', () => this.selectOutputDir());
    document.getElementById('saveSettingsBtn').addEventListener('click', () => this.saveSettings());
    document.getElementById('refreshFilesBtn').addEventListener('click', () => this.loadFiles());
  }

  // 切换Tab
  switchTab(tabName) {
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab').forEach(tab => {
      tab.classList.toggle('active', tab.id === `${tabName}Tab`);
    });

    if (tabName === 'history') {
      this.loadFiles();
    }
  }

  // 从剪贴板粘贴
  async pasteFromClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      const input = document.getElementById('urlInput');
      input.value = input.value ? input.value + '\n' + text : text;
      this.parseUrls(input.value);
    } catch (error) {
      this.showToast('无法访问剪贴板', 'error');
    }
  }

  // 解析URL
  parseUrls(text) {
    this.urls = text.split('\n')
      .map(line => line.trim())
      .filter(line => this.isValidUrl(line));

    this.updateUrlPreview();
  }

  // 验证URL
  isValidUrl(string) {
    try {
      const url = new URL(string);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }

  // 更新URL预览
  updateUrlPreview() {
    const preview = document.getElementById('urlPreview');
    const count = document.getElementById('urlCount');

    count.textContent = this.urls.length;

    if (this.urls.length === 0) {
      preview.innerHTML = '';
      return;
    }

    preview.innerHTML = this.urls.map((url, index) => `
      <div class="url-item">
        <span class="url-text" title="${url}">${url}</span>
        <button class="remove-btn" data-index="${index}">×</button>
      </div>
    `).join('');

    // 绑定删除事件
    preview.querySelectorAll('.remove-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const index = parseInt(e.target.dataset.index);
        this.removeUrl(index);
      });
    });
  }

  // 移除URL
  removeUrl(index) {
    this.urls.splice(index, 1);
    document.getElementById('urlInput').value = this.urls.join('\n');
    this.updateUrlPreview();
  }

  // 清空URL
  clearUrls() {
    this.urls = [];
    document.getElementById('urlInput').value = '';
    this.updateUrlPreview();
  }

  // 开始转换
  async startConvert() {
    if (this.isConverting) {
      return;
    }

    if (this.urls.length === 0) {
      this.showToast('请添加要转换的链接', 'error');
      return;
    }

    this.isConverting = true;
    const convertBtn = document.getElementById('convertBtn');
    convertBtn.disabled = true;
    convertBtn.innerHTML = '<span class="loading"></span> 转换中...';

    // 显示进度区域
    const progressCard = document.getElementById('progressCard');
    const taskList = document.getElementById('taskList');
    progressCard.style.display = 'block';
    taskList.innerHTML = '';

    // 获取选项
    const format = document.querySelector('input[name="format"]:checked').value;
    const options = {
      waitForImages: document.getElementById('waitForImages').checked,
      wechatMode: document.getElementById('wechatMode').checked
    };

    // 重置进度
    this.updateProgress(0, this.urls.length);

    try {
      const results = await window.electronAPI.convertBatch(this.urls, format, options);
      
      const successCount = results.filter(r => r.success).length;
      this.showToast(`完成！成功 ${successCount}/${this.urls.length}`, successCount > 0 ? 'success' : 'error');
    } catch (error) {
      this.showToast('转换失败: ' + error.message, 'error');
    } finally {
      this.isConverting = false;
      convertBtn.disabled = false;
      convertBtn.innerHTML = '🚀 开始转换';
    }
  }

  // 设置进度监听
  setupProgressListener() {
    window.electronAPI.onConvertProgress((progress) => {
      this.handleProgress(progress);
    });
  }

  // 处理进度更新
  handleProgress(progress) {
    const taskList = document.getElementById('taskList');
    
    // 查找或创建任务项
    let taskItem = document.getElementById(`task-${progress.taskId}`);
    
    if (!taskItem) {
      taskItem = document.createElement('div');
      taskItem.className = 'task-item';
      taskItem.id = `task-${progress.taskId}`;
      taskItem.innerHTML = `
        <span class="status-icon">○</span>
        <span class="task-url">${this.truncateUrl(progress.url)}</span>
        <span class="task-status">准备中...</span>
      `;
      taskList.appendChild(taskItem);
    }

    // 更新状态
    const statusIcon = taskItem.querySelector('.status-icon');
    const statusText = taskItem.querySelector('.task-status');

    switch (progress.status) {
      case 'loading':
        taskItem.className = 'task-item processing';
        statusIcon.textContent = '◐';
        statusText.textContent = '加载页面...';
        break;
      case 'processing':
        taskItem.className = 'task-item processing';
        statusIcon.textContent = '◐';
        statusText.textContent = '处理中...';
        break;
      case 'completed':
        taskItem.className = 'task-item completed';
        statusIcon.textContent = '✓';
        statusText.textContent = progress.filename || '完成';
        break;
      case 'error':
        taskItem.className = 'task-item error';
        statusIcon.textContent = '✗';
        statusText.textContent = progress.error || '失败';
        break;
    }

    // 更新总体进度
    const completed = taskList.querySelectorAll('.task-item.completed, .task-item.error').length;
    this.updateProgress(completed, this.urls.length);
  }

  // 更新进度条
  updateProgress(completed, total) {
    const progressFill = document.getElementById('progressFill');
    const progressText = document.getElementById('progressText');

    const percent = total > 0 ? (completed / total) * 100 : 0;
    progressFill.style.width = `${percent}%`;
    progressText.textContent = `${completed} / ${total}`;
  }

  // 打开输出目录
  openOutputDir() {
    window.electronAPI.openOutputDir();
  }

  // 选择输出目录
  async selectOutputDir() {
    const dir = await window.electronAPI.selectOutputDir();
    if (dir) {
      document.getElementById('outputDirInput').value = dir;
      this.settings.outputDir = dir;
    }
  }

  // 保存设置
  async saveSettings() {
    const settings = {
      outputDir: document.getElementById('outputDirInput').value,
      concurrent: parseInt(document.getElementById('concurrentSelect').value),
      waitForImages: document.getElementById('defaultWaitImages').checked,
      wechatMode: document.getElementById('defaultWechatMode').checked
    };

    await window.electronAPI.saveSettings(settings);
    this.settings = settings;
    this.showToast('设置已保存', 'success');
  }

  // 加载文件列表
  async loadFiles() {
    const files = await window.electronAPI.getFiles();
    const fileList = document.getElementById('fileList');

    if (files.length === 0) {
      fileList.innerHTML = '<div class="empty-state"><p>暂无转换记录</p></div>';
      return;
    }

    fileList.innerHTML = files.map(file => `
      <div class="file-item">
        <span class="file-icon">${file.name.endsWith('.pdf') ? '📄' : '📝'}</span>
        <div class="file-info">
          <div class="file-name">${file.name}</div>
          <div class="file-meta">${this.formatFileSize(file.size)} · ${this.formatDate(file.created)}</div>
        </div>
        <div class="file-actions">
          <button class="btn btn-small" onclick="app.openFile('${file.path}')">打开</button>
          <button class="btn btn-small btn-danger" onclick="app.deleteFile('${file.path}')">删除</button>
        </div>
      </div>
    `).join('');
  }

  // 打开文件
  openFile(path) {
    window.electronAPI.openFile(path);
  }

  // 删除文件
  async deleteFile(path) {
    const result = await window.electronAPI.deleteFile(path);
    if (result.success) {
      this.loadFiles();
      this.showToast('文件已删除', 'success');
    }
  }

  // 截断URL
  truncateUrl(url) {
    return url.length > 60 ? url.substring(0, 60) + '...' : url;
  }

  // 格式化文件大小
  formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  // 格式化日期
  formatDate(date) {
    return new Date(date).toLocaleString('zh-CN');
  }

  // 显示提示
  showToast(message, type = '') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type}`;
    
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
      toast.classList.remove('show');
    }, 3000);
  }
}

// 初始化应用
const app = new App();
