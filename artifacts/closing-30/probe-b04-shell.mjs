// CLOSING-30 / B04 252/254/258 壳负向独立探针。
// Playwright runner 在本环境挂在 webServer/浏览器启动阶段；本探针用 puppeteer-core
// + 系统 Chrome 直连真实服务，只读页面并输出逐项 PASS/FAIL。
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';

const PORT = '15199';
const BASE = `http://127.0.0.1:${PORT}`;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const server = spawn(process.execPath, ['src/server/main.js'], {
  env: { ...process.env, R275_PORT: PORT },
  stdio: 'ignore',
});

async function waitHealth() {
  for (let i = 0; i < 80; i += 1) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('server did not become healthy');
}

let browser;
try {
  await waitHealth();
  browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await page.goto(`${BASE}/#/dashboard`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-testid="dashboard-page"]', { timeout: 20000 });
  await new Promise((resolve) => setTimeout(resolve, 1000));

  const result = await page.evaluate(() => {
    const dashboard = document.querySelector('[data-testid="dashboard-page"]');
    const topbar = document.querySelector('[data-testid="topbar"]');
    const text = (dashboard && dashboard.innerText) || '';
    const buttons = topbar
      ? [...topbar.querySelectorAll('button')].map((button) => ({
        text: (button.innerText || '').trim(),
        label: button.getAttribute('aria-label'),
        title: button.getAttribute('title'),
        testid: button.getAttribute('data-testid'),
      }))
      : [];
    return {
      dashboardVisible: Boolean(dashboard),
      h1Count: document.querySelectorAll('h1').length,
      hasStandalonePreview: text.includes('独立预览'),
      hasSampleText: text.includes('全部数据为示例'),
      hasRetry: text.includes('重试'),
      hasManualRefresh: text.includes('手动刷新'),
      topbarButtons: buttons,
      topbarNames: buttons.map((b) => b.label || b.title || b.text).filter(Boolean),
      topbarText: topbar ? topbar.innerText : '',
    };
  });

  const names = result.topbarNames;
  const checks = {
    '252 dashboard visible': result.dashboardVisible,
    '252 h1 count = 0': result.h1Count === 0,
    '252 no 独立预览': !result.hasStandalonePreview,
    '252 no 全部数据为示例': !result.hasSampleText,
    '254 topbar has 下载': names.includes('下载'),
    '254 topbar has 仪表盘': names.includes('仪表盘'),
    '254 topbar has 设置': names.includes('设置'),
    '254 topbar has no 日志': !names.includes('日志'),
    '254 topbar has no S04': !names.includes('S04'),
    '254 topbar has no 端口监控': !result.topbarText.includes('端口监控'),
    '254 topbar has no 抓取任务': !result.topbarText.includes('抓取任务'),
    '254 topbar has no 运行状态': !result.topbarText.includes('运行状态'),
    '254 topbar has no 统计': !result.topbarText.includes('统计'),
    '254 topbar has no 查新': !result.topbarText.includes('查新'),
    '254 topbar has no 队列': !result.topbarText.includes('队列'),
    '258 no 重试': !result.hasRetry,
    '258 no 手动刷新': !result.hasManualRefresh,
  };
  console.log(JSON.stringify({ result, checks }, null, 1));
  const failed = Object.entries(checks).filter(([, ok]) => !ok);
  console.log(failed.length === 0 ? 'PROBE_PASS' : `PROBE_FAIL ${JSON.stringify(failed)}`);
  process.exitCode = failed.length === 0 ? 0 : 1;
} finally {
  if (browser) await browser.close();
  server.kill();
}
