// B05 M2 e2e：GM-043（seq 648/653）重启恢复上次选择的筛选模式。真实重启＝把本轮临时夹具库
// 复制到新目录 → 启动真正的组合根 `src/server/main.js` 新进程 → **全新浏览器**（无任何会话态）。
// 判断面：首屏 GET 带 `strict`、控件选中态、首次取数仍按该模式出料（不是「默认某模式」）。
// 本文件用自有浏览器实例（夹具 page 绑定被关闭的旧进程），故直接取 @playwright/test 的 test。
import { test, expect, chromium } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';
import { listenFree } from '../../integration/_listen.js';

test('648/653 真实重启后恢复上次筛选模式并用于首屏取数', async () => {
  const env = await startWaterfallEnv();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-wf-restart-'));
  let child = null;
  let browser = null;
  try {
    await seedWaterfall(env, { count: 45 });
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const first = await browser.newPage();
    await first.goto(env.baseUrl);
    await expect(first.locator('[data-testid^="waterfall-item-"]')).toHaveCount(40);
    const refreshed = first.waitForResponse((r) => r.url().endsWith('/api/waterfall/refresh'));
    await first.getByTestId('filter-strict').click(); // 真实控件：偏好落库 + 视图重建
    await refreshed;
    const saved = await (await first.request.get(`${env.baseUrl}/api/ui-prefs/waterfall_strict`)).json();
    expect(saved.value).toBe('strict'); // 前置事实：选择确已持久化
    await browser.close();
    browser = null;
    // 只复制本轮临时夹具库（非生产库），以该库启动真组合根新进程
    env.db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    fs.copyFileSync(path.join(env.dir, 'e2e.db'), path.join(dir, 'r275.db'));
    await env.close();
    const reserve = http.createServer();
    const port = await listenFree(reserve);
    await new Promise((resolve) => reserve.close(resolve));
    child = spawn(process.execPath, ['src/server/main.js'], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        R275_DATA_DIR: dir,
        R275_LIBRARY_ROOT: path.join(dir, 'library'),
        R275_PORT: String(port),
      },
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`新进程启动超时：${stdout} ${stderr}`)), 20000);
      child.stdout.on('data', () => {
        if (stdout.includes('R275 访问地址:')) {
          clearTimeout(timer);
          resolve();
        }
      });
      child.once('exit', (code) => {
        clearTimeout(timer);
        reject(new Error(`新进程提前退出 code=${code}：${stderr}`));
      });
    });
    // 全新浏览器、全新页面：只凭持久化的偏好恢复
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const next = await browser.newPage();
    const initial = next.waitForResponse((r) => new URL(r.url()).pathname === '/api/waterfall');
    await next.goto(`http://127.0.0.1:${port}/`);
    const response = await initial;
    // 1.2-12：状态取根节点 data-wf-state（只读观测面），不回读组件实例。
    await next.waitForFunction(() => document.querySelector('[data-testid="waterfall-page"]')?.dataset.wfState === 'ready');
    const ui = await next.evaluate(() => ({
      items: document.querySelectorAll('[data-testid^="waterfall-item-"]').length,
      strictActive: document.querySelector('[data-testid="filter-strict"]').className.includes('wf-filter__mode--active'),
      lenientActive: document.querySelector('[data-testid="filter-lenient"]').className.includes('wf-filter__mode--active'),
    }));
    // ① 首屏请求带着已保存的模式；② 控件选中态＝该值（不新增 data-value）；③ 首屏照常出料
    expect(new URL(response.url()).searchParams.get('strict')).toBe('strict');
    expect(ui).toEqual({ items: 40, strictActive: true, lenientActive: false });
    const reread = await (await next.request.get(`http://127.0.0.1:${port}/api/ui-prefs/waterfall_strict`)).json();
    expect(reread.value).toBe('strict'); // 恢复是读取，不改写持久值
  } finally {
    if (browser) await browser.close();
    if (child && child.exitCode === null) {
      const ended = new Promise((resolve) => child.once('exit', resolve));
      child.kill();
      await ended;
    }
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
