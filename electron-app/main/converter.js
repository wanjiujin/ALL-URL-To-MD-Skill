// main/converter.js - 核心转换引擎

const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const TurndownService = require('turndown');
const sanitize = require('sanitize-filename');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// 使用反检测插件
puppeteer.use(StealthPlugin());

// 生成UUID
function uuidv4() {
  return crypto.randomUUID();
}

class Converter {
  constructor(store) {
    this.store = store;
    this.browser = null;
    this.activeTasks = new Map();
    this.turndownService = new TurndownService({
      headingStyle: 'atx',
      codeBlockStyle: 'fenced'
    });
  }

  // 初始化浏览器
  async initBrowser() {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: 'new',
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--window-size=1920,1080'
        ]
      });
    }
    return this.browser;
  }

  // 关闭浏览器
  async closeBrowser() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  // 转换单个URL
  async convertUrl(url, format, options = {}, onProgress) {
    const taskId = uuidv4();
    const outputDir = this.store.get('outputDir');
    
    try {
      onProgress && onProgress({ taskId, status: 'starting', url });

      // 初始化浏览器
      const browser = await this.initBrowser();
      const page = await browser.newPage();

      // 设置视口和UA
      await page.setViewport({ width: 1920, height: 1080 });
      await page.setUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      );

      // 检测是否微信
      const isWechat = url.includes('mp.weixin.qq.com') || options.wechatMode;

      onProgress && onProgress({ taskId, status: 'loading', url });

      // 如果是微信，注入反检测脚本
      if (isWechat) {
        await this.injectWechatAntiDetection(page);
      }

      // 访问页面
      await page.goto(url, {
        waitUntil: 'networkidle0',
        timeout: 60000
      });

      // 等待页面加载
      await page.waitForSelector('body');

      onProgress && onProgress({ taskId, status: 'processing', url });

      // 处理懒加载图片
      if (options.waitForImages) {
        await this.handleLazyImages(page);
      }

      // 提取页面数据
      const pageData = await this.extractPageData(page, isWechat);

      // 生成文件名
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const baseFilename = sanitize(pageData.title || 'untitled').substring(0, 100);
      const filename = `${baseFilename}_${timestamp}.${format}`;
      const outputPath = path.join(outputDir, filename);

      let result;

      if (format === 'pdf') {
        result = await this.generatePdf(page, outputPath, pageData, isWechat);
      } else {
        result = await this.generateMarkdown(pageData, outputPath);
      }

      await page.close();

      onProgress && onProgress({ 
        taskId, 
        status: 'completed', 
        url, 
        filename, 
        outputPath 
      });

      return {
        success: true,
        filename,
        outputPath,
        title: pageData.title
      };

    } catch (error) {
      onProgress && onProgress({ 
        taskId, 
        status: 'error', 
        url, 
        error: error.message 
      });

      return {
        success: false,
        url,
        error: error.message
      };
    }
  }

  // 注入微信反检测
  async injectWechatAntiDetection(page) {
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => false });
      Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3, 4, 5] });
      Object.defineProperty(navigator, 'languages', { get: () => ['zh-CN', 'zh'] });
      window.chrome = { runtime: {} };
    });
  }

  // 处理懒加载图片
  async handleLazyImages(page) {
    await page.evaluate(async () => {
      // 触发懒加载
      const lazyImages = document.querySelectorAll('img[data-src], img[data-original], img[loading="lazy"]');
      for (const img of lazyImages) {
        const dataSrc = img.getAttribute('data-src') || img.getAttribute('data-original');
        if (dataSrc) {
          img.src = dataSrc;
        }
      }

      // 等待图片加载
      const images = Array.from(document.querySelectorAll('img'));
      await Promise.all(images.map(img => {
        if (img.complete) return Promise.resolve();
        return new Promise(resolve => {
          img.onload = resolve;
          img.onerror = resolve;
          setTimeout(resolve, 5000);
        });
      }));
    });

    await new Promise(r => setTimeout(r, 1000));
  }

  // 提取页面数据
  async extractPageData(page, isWechat) {
    return await page.evaluate((isWechat) => {
      let title = '';
      let content = '';
      let html = '';

      if (isWechat) {
        title = document.querySelector('#activity-name')?.textContent?.trim() || '';
        const article = document.querySelector('#js_content');
        if (article) {
          content = article.innerText;
          html = article.innerHTML;
        }
      } else {
        title = document.title;
        const main = document.querySelector('article') || 
                     document.querySelector('main') ||
                     document.body;
        content = main?.innerText || '';
        html = main?.innerHTML || '';
      }

      const images = Array.from(document.querySelectorAll('img'))
        .map(img => ({
          src: img.getAttribute('data-src') || img.src,
          alt: img.alt || ''
        }))
        .filter(img => img.src && !img.src.startsWith('data:'));

      return { title, content, html, images, url: window.location.href };
    }, isWechat);
  }

  // 生成PDF
  async generatePdf(page, outputPath, pageData, isWechat) {
    if (isWechat) {
      // 清理微信页面
      await page.evaluate(() => {
        const removeSelectors = [
          '#js_a_footer', '#js_toolbar', '.qr_code_pc',
          '#js_pc_qr_code', '.discuss_container', '#js_article_report'
        ];
        removeSelectors.forEach(sel => {
          document.querySelectorAll(sel).forEach(el => el.remove());
        });
        document.querySelectorAll('img').forEach(img => {
          img.style.maxWidth = '100%';
          img.style.height = 'auto';
        });
      });
    }

    await page.pdf({
      path: outputPath,
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20mm',
        right: '15mm',
        bottom: '20mm',
        left: '15mm'
      },
      displayHeaderFooter: true,
      headerTemplate: `
        <div style="width: 100%; font-size: 10px; padding: 5px 15px; text-align: center; border-bottom: 1px solid #eee;">
          <span style="color: #666;">${pageData.title || 'Document'}</span>
        </div>
      `,
      footerTemplate: `
        <div style="width: 100%; font-size: 10px; padding: 5px 15px; text-align: center; border-top: 1px solid #eee;">
          <span style="color: #666;">第 <span class="pageNumber"></span> 页，共 <span class="totalPages"></span> 页</span>
        </div>
      `
    });

    return { path: outputPath };
  }

  // 生成Markdown
  async generateMarkdown(pageData, outputPath) {
    let markdown = `# ${pageData.title || 'Untitled'}\n\n`;
    markdown += `> 原文链接: [${pageData.url}](${pageData.url})\n\n`;
    markdown += `> 生成时间: ${new Date().toLocaleString('zh-CN')}\n\n---\n\n`;

    // 转换HTML为Markdown
    const content = this.turndownService.turndown(pageData.html || '');
    markdown += content;

    fs.writeFileSync(outputPath, markdown, 'utf-8');

    return { path: outputPath };
  }

  // 批量转换
  async convertBatch(urls, format, options, onProgress) {
    const results = [];
    const concurrent = this.store.get('concurrent') || 2;

    for (let i = 0; i < urls.length; i += concurrent) {
      const batch = urls.slice(i, i + concurrent);
      const promises = batch.map(url => this.convertUrl(url, format, options, onProgress));
      const batchResults = await Promise.all(promises);
      results.push(...batchResults);
    }

    return results;
  }
}

module.exports = Converter;
