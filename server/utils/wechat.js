// utils/wechat.js - 微信公众号反爬处理

class WechatHandler {
  constructor() {
    this.userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
  }

  // 准备微信页面
  static async preparePage(page) {
    // 设置额外的Headers
    await page.setExtraHTTPHeaders({
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Connection': 'keep-alive'
    });

    // 注入反检测脚本
    await page.evaluateOnNewDocument(() => {
      // 覆盖webdriver属性
      Object.defineProperty(navigator, 'webdriver', {
        get: () => false
      });

      // 覆盖plugins
      Object.defineProperty(navigator, 'plugins', {
        get: () => [1, 2, 3, 4, 5]
      });

      // 覆盖languages
      Object.defineProperty(navigator, 'languages', {
        get: () => ['zh-CN', 'zh', 'en']
      });

      // 覆盖chrome属性
      window.chrome = {
        runtime: {}
      };

      // 覆盖permissions
      const originalQuery = window.navigator.permissions.query;
      window.navigator.permissions.query = (parameters) => (
        parameters.name === 'notifications' ?
          Promise.resolve({ state: Notification.permission }) :
          originalQuery(parameters)
      );
    });
  }

  // 等待微信文章加载
  static async waitForWechatArticle(page, timeout = 30000) {
    try {
      // 等待主要内容加载
      await page.waitForSelector('#js_content', { timeout });
      
      // 等待标题加载
      await page.waitForSelector('#activity-name', { timeout });
      
      // 滚动页面以触发懒加载
      await this.scrollPage(page);
      
      // 等待图片加载
      await this.waitForImages(page);
      
      return true;
    } catch (error) {
      console.error('Wechat article load error:', error);
      return false;
    }
  }

  // 滚动页面
  static async scrollPage(page) {
    await page.evaluate(async () => {
      const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
      
      // 滚动到页面底部
      const scrollHeight = document.body.scrollHeight;
      const viewportHeight = window.innerHeight;
      const steps = Math.ceil(scrollHeight / viewportHeight);
      
      for (let i = 0; i < steps; i++) {
        window.scrollTo(0, viewportHeight * i);
        await delay(300);
      }
      
      // 滚动回顶部
      window.scrollTo(0, 0);
    });
  }

  // 等待图片加载
  static async waitForImages(page) {
    await page.evaluate(async () => {
      const images = Array.from(document.querySelectorAll('img[data-src], img[src]'));
      
      await Promise.all(images.map(img => {
        return new Promise((resolve) => {
          // 触发懒加载
          const dataSrc = img.getAttribute('data-src');
          if (dataSrc) {
            img.src = dataSrc;
          }
          
          if (img.complete) {
            resolve();
          } else {
            img.onload = resolve;
            img.onerror = resolve;
            // 设置超时
            setTimeout(resolve, 5000);
          }
        });
      }));
    });

    // 额外等待
    await page.waitForTimeout(1000);
  }

  // 清理微信页面
  static async cleanWechatPage(page) {
    await page.evaluate(() => {
      // 移除干扰元素
      const selectorsToRemove = [
        '#js_a_footer',
        '#js_toolbar',
        '#js_article_report',
        '.qr_code_pc',
        '#js_pc_qr_code',
        '.discuss_container',
        '.reward_area',
        '#js_cmt_area',
        '.a_dialog'
      ];

      selectorsToRemove.forEach(selector => {
        document.querySelectorAll(selector).forEach(el => el.remove());
      });

      // 移除内联样式（可选）
      // document.querySelectorAll('[style]').forEach(el => el.removeAttribute('style'));
    });
  }

  // 提取微信文章数据
  static async extractWechatArticle(page) {
    return await page.evaluate(() => {
      const title = document.querySelector('#activity-name')?.textContent?.trim() || '';
      const author = document.querySelector('#js_name')?.textContent?.trim() || '';
      const publishTime = document.querySelector('#publish_time')?.textContent?.trim() || '';
      
      const contentElement = document.querySelector('#js_content');
      const content = contentElement?.innerText || '';
      const html = contentElement?.innerHTML || '';

      // 提取图片
      const images = Array.from(contentElement?.querySelectorAll('img') || []).map(img => ({
        src: img.getAttribute('data-src') || img.src,
        alt: img.alt || ''
      })).filter(img => img.src && !img.src.startsWith('data:'));

      return {
        title,
        author,
        publishTime,
        content,
        html,
        images,
        url: window.location.href
      };
    });
  }
}

module.exports = WechatHandler;
