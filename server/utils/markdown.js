// utils/markdown.js - Markdown生成工具

const TurndownService = require('turndown');
const turndownPluginGfm = require('turndown-plugin-gfm');
const fs = require('fs');
const path = require('path');

const { gfm } = turndownPluginGfm;

class MarkdownGenerator {
  constructor() {
    this.turndownService = new TurndownService({
      headingStyle: 'atx',
      codeBlockStyle: 'fenced',
      bulletListMarker: '-'
    });

    // 使用GFM插件
    this.turndownService.use(gfm);

    // 自定义规则
    this.setupCustomRules();
  }

  setupCustomRules() {
    // 处理图片
    this.turndownService.addRule('images', {
      filter: 'img',
      replacement: (content, node) => {
        const src = node.getAttribute('data-src') || node.getAttribute('src') || '';
        const alt = node.getAttribute('alt') || '';
        
        if (!src || src.startsWith('data:')) {
          return '';
        }
        
        return `![${alt}](${src})\n\n`;
      }
    });

    // 处理链接
    this.turndownService.addRule('links', {
      filter: 'a',
      replacement: (content, node) => {
        const href = node.getAttribute('href') || '';
        if (!href || href.startsWith('javascript:')) {
          return content;
        }
        return `[${content}](${href})`;
      }
    });

    // 移除脚本和样式
    this.turndownService.remove(['script', 'style', 'noscript']);
  }

  async generate(pageData, outputPath) {
    let markdown = '';

    // 添加标题
    if (pageData.title) {
      markdown += `# ${pageData.title}\n\n`;
    }

    // 添加元信息
    if (pageData.url) {
      markdown += `> 原文链接: [${pageData.url}](${pageData.url})\n\n`;
    }

    markdown += `> 生成时间: ${new Date().toLocaleString('zh-CN')}\n\n---\n\n`;

    // 转换HTML为Markdown
    const content = this.turndownService.turndown(pageData.html || '');
    markdown += content;

    // 处理图片（可选：下载图片到本地）
    // markdown = await this.downloadImages(markdown, outputPath);

    // 写入文件
    fs.writeFileSync(outputPath, markdown, 'utf-8');

    return {
      path: outputPath,
      size: fs.statSync(outputPath).size
    };
  }

  // 可选：下载图片到本地
  async downloadImages(markdown, outputPath) {
    // 实现图片下载逻辑
    // 1. 提取所有图片URL
    // 2. 下载图片到本地
    // 3. 替换Markdown中的图片链接
    return markdown;
  }
}

module.exports = MarkdownGenerator;
