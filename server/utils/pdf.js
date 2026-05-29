// utils/pdf.js - PDF生成工具

const fs = require('fs');
const path = require('path');

class PDFGenerator {
  constructor() {
    this.defaultOptions = {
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
          <span style="color: #666;">{{title}}</span>
        </div>
      `,
      footerTemplate: `
        <div style="width: 100%; font-size: 10px; padding: 5px 15px; text-align: center; border-top: 1px solid #eee;">
          <span style="color: #666;">第 <span class="pageNumber"></span> 页，共 <span class="totalPages"></span> 页</span>
        </div>
      `
    };
  }

  async generate(page, outputPath, options = {}) {
    const pdfOptions = {
      ...this.defaultOptions,
      path: outputPath,
      headerTemplate: this.defaultOptions.headerTemplate.replace('{{title}}', options.title || 'Document')
    };

    // 微信文章特殊处理
    if (options.isWechat) {
      await this.prepareWechatPage(page);
    }

    // 生成PDF
    await page.pdf(pdfOptions);

    return {
      path: outputPath,
      size: fs.statSync(outputPath).size
    };
  }

  async prepareWechatPage(page) {
    // 微信文章PDF优化
    await page.evaluate(() => {
      // 移除微信特定的干扰元素
      const removeSelectors = [
        '#js_a_footer',
        '#js_toolbar',
        '.qr_code_pc',
        '#js_pc_qr_code',
        '.discuss_container',
        '#js_article_report'
      ];

      removeSelectors.forEach(selector => {
        document.querySelectorAll(selector).forEach(el => el.remove());
      });

      // 优化图片显示
      document.querySelectorAll('img').forEach(img => {
        img.style.maxWidth = '100%';
        img.style.height = 'auto';
      });

      // 移除广告
      document.querySelectorAll('[id*="ad"], [class*="ad"]').forEach(el => el.remove());
    });
  }
}

module.exports = PDFGenerator;
