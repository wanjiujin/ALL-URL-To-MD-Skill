// routes/convert.js - 转换路由

const express = require('express');
const router = express.Router();
const path = require('path');
const sanitize = require('sanitize-filename');
const { v4: uuidv4 } = require('uuid');

const BrowserManager = require('../utils/browser');
const PDFGenerator = require('../utils/pdf');
const MarkdownGenerator = require('../utils/markdown');
const WechatHandler = require('../utils/wechat');

// 转换任务队列（内存存储，生产环境应使用Redis等）
const taskQueue = new Map();

// 转换URL
router.post('/', async (req, res) => {
  try {
    const { url, format = 'pdf', options = {} } = req.body;

    // 验证URL
    if (!url) {
      return res.status(400).json({ 
        success: false, 
        error: 'URL is required' 
      });
    }

    // 验证格式
    if (!['pdf', 'md'].includes(format)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid format. Use "pdf" or "md"' 
      });
    }

    const taskId = uuidv4();
    
    // 异步执行转换
    convertTask(taskId, url, format, options)
      .then(result => {
        taskQueue.set(taskId, { status: 'completed', result });
      })
      .catch(error => {
        taskQueue.set(taskId, { status: 'failed', error: error.message });
      });

    // 立即返回任务ID
    res.json({
      success: true,
      taskId,
      message: 'Conversion started'
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// 同步转换（等待完成）
router.post('/sync', async (req, res) => {
  try {
    const { url, format = 'pdf', options = {} } = req.body;

    if (!url) {
      return res.status(400).json({ 
        success: false, 
        error: 'URL is required' 
      });
    }

    const result = await convertUrl(url, format, options);
    res.json(result);

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// 查询任务状态
router.get('/task/:taskId', (req, res) => {
  const task = taskQueue.get(req.params.taskId);
  
  if (!task) {
    return res.status(404).json({ 
      success: false, 
      error: 'Task not found' 
    });
  }

  res.json(task);
});

// 批量转换
router.post('/batch', async (req, res) => {
  try {
    const { urls, format = 'pdf', options = {} } = req.body;

    if (!urls || !Array.isArray(urls) || urls.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'URLs array is required' 
      });
    }

    const batchId = uuidv4();
    const results = [];

    // 顺序处理每个URL（可改为并发）
    for (const url of urls) {
      try {
        const result = await convertUrl(url, format, options);
        results.push(result);
      } catch (error) {
        results.push({
          success: false,
          url,
          error: error.message
        });
      }
    }

    res.json({
      success: true,
      batchId,
      total: urls.length,
      completed: results.filter(r => r.success).length,
      results
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// 核心转换函数
async function convertTask(taskId, url, format, options) {
  taskQueue.set(taskId, { status: 'processing' });
  
  try {
    const result = await convertUrl(url, format, options);
    return result;
  } catch (error) {
    taskQueue.set(taskId, { status: 'failed', error: error.message });
    throw error;
  }
}

// URL转换核心逻辑
async function convertUrl(url, format, options) {
  const {
    waitForImages = true,
    wechatMode = false,
    outputDir = path.join(__dirname, '../../output'),
    timeout = 60000
  } = options;

  const browserManager = new BrowserManager();
  let page;

  try {
    // 启动浏览器
    page = await browserManager.launch();

    // 检测是否微信链接
    const isWechat = url.includes('mp.weixin.qq.com') || wechatMode;

    // 设置超时
    page.setDefaultTimeout(timeout);

    // 如果是微信，使用特殊处理
    if (isWechat) {
      await WechatHandler.preparePage(page);
    }

    // 访问页面
    console.log(`Loading: ${url}`);
    await page.goto(url, {
      waitUntil: 'networkidle0',
      timeout: timeout
    });

    // 等待页面加载
    await page.waitForSelector('body');

    // 处理图片懒加载
    if (waitForImages) {
      await handleLazyImages(page);
    }

    // 提取页面内容
    const pageData = await extractPageData(page, isWechat);

    // 生成文件名
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const baseFilename = sanitize(pageData.title || 'untitled').substring(0, 100);
    const filename = `${baseFilename}_${timestamp}.${format}`;
    const outputPath = path.join(outputDir, filename);

    let result;

    if (format === 'pdf') {
      // 生成PDF
      const pdfGenerator = new PDFGenerator();
      result = await pdfGenerator.generate(page, outputPath, {
        title: pageData.title,
        url: url,
        isWechat
      });
    } else {
      // 生成Markdown
      const mdGenerator = new MarkdownGenerator();
      result = await mdGenerator.generate(pageData, outputPath);
    }

    return {
      success: true,
      filename,
      downloadUrl: `/output/${filename}`,
      title: pageData.title,
      url: url,
      format
    };

  } catch (error) {
    console.error('Conversion error:', error);
    return {
      success: false,
      url,
      error: error.message
    };
  } finally {
    if (page) {
      await browserManager.close();
    }
  }
}

// 处理懒加载图片
async function handleLazyImages(page) {
  await page.evaluate(async () => {
    // 查找所有懒加载图片
    const lazyImages = document.querySelectorAll('img[data-src], img[data-original], img[loading="lazy"]');
    
    for (const img of lazyImages) {
      const dataSrc = img.getAttribute('data-src') || img.getAttribute('data-original');
      if (dataSrc) {
        img.src = dataSrc;
      }
    }

    // 等待所有图片加载
    const images = Array.from(document.querySelectorAll('img'));
    await Promise.all(images.map(img => {
      if (img.complete) return Promise.resolve();
      return new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
        // 设置超时
        setTimeout(resolve, 5000);
      });
    }));
  });

  // 额外等待确保图片渲染
  await page.waitForTimeout(1000);
}

// 提取页面数据
async function extractPageData(page, isWechat) {
  return await page.evaluate((isWechat) => {
    let title = '';
    let content = '';
    let html = '';

    if (isWechat) {
      // 微信公众号文章提取
      title = document.querySelector('#activity-name')?.textContent?.trim() || '';
      const articleContent = document.querySelector('#js_content');
      if (articleContent) {
        content = articleContent.innerText;
        html = articleContent.innerHTML;
      }
    } else {
      // 通用网页提取
      title = document.title;
      
      // 尝试找到主要内容
      const mainContent = document.querySelector('article') ||
                         document.querySelector('main') ||
                         document.querySelector('.content') ||
                         document.querySelector('#content') ||
                         document.body;
      
      content = mainContent?.innerText || '';
      html = mainContent?.innerHTML || '';
    }

    // 提取图片信息
    const images = Array.from(document.querySelectorAll('img')).map(img => ({
      src: img.getAttribute('data-src') || img.src,
      alt: img.alt || ''
    })).filter(img => img.src && !img.src.startsWith('data:'));

    return {
      title,
      content,
      html,
      images,
      url: window.location.href
    };
  }, isWechat);
}

module.exports = router;
