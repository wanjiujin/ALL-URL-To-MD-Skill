// utils/browser.js - Puppeteer浏览器管理

const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const AdblockerPlugin = require('puppeteer-extra-plugin-adblocker');

// 使用插件绕过反爬检测
puppeteer.use(StealthPlugin());
puppeteer.use(AdblockerPlugin({ blockTrackers: true }));

class BrowserManager {
  constructor(options = {}) {
    this.options = {
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        '--window-size=1920,1080',
        '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      ],
      ...options
    };
    this.browser = null;
    this.page = null;
  }

  async launch() {
    this.browser = await puppeteer.launch(this.options);
    this.page = await this.browser.newPage();

    // 设置视口
    await this.page.setViewport({
      width: 1920,
      height: 1080
    });

    // 设置User-Agent
    await this.page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    );

    // 拦截请求（可选）
    await this.setupRequestInterception();

    return this.page;
  }

  async setupRequestInterception() {
    await this.page.setRequestInterception(true);

    this.page.on('request', (request) => {
      const resourceType = request.resourceType();
      
      // 阻止不必要的资源（可选，加速加载）
      const blockedTypes = ['font', 'stylesheet', 'image']; // 根据需要调整
      
      if (blockedTypes.includes(resourceType)) {
        request.abort();
      } else {
        request.continue();
      }
    });
  }

  async close() {
    if (this.page) {
      await this.page.close();
    }
    if (this.browser) {
      await this.browser.close();
    }
  }

  async screenshot(fullPage = true) {
    if (!this.page) {
      throw new Error('Page not initialized');
    }
    return await this.page.screenshot({ fullPage });
  }

  async getContent() {
    if (!this.page) {
      throw new Error('Page not initialized');
    }
    return await this.page.content();
  }
}

module.exports = BrowserManager;
