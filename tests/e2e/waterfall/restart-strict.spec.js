// B05 M2 e2e：GM-043（seq 648/653）重启恢复上次选择的筛选模式。真实重启＝把本轮临时夹具库
// 复制到新目录 → 启动真正的组合根 `src/server/main.js` 新进程 → **全新浏览器**（无任何会话态）。
// 判断面：首屏 GET 带 `strict`、控件选中态、首次取数仍按该模式出料（不是「默认某模式」）。
// 本文件用自有浏览器实例（夹具 page 绑定被关闭的旧进程），故直接取 @playwright/test 的 test。
import { test, expect, chromium } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';
import { startMainServer } from '../fixtures/main-server.js';

test('648/653 真实重启后恢复上次筛选模式并用于首屏取数', async () => {
  const env = await startWaterfallEnv();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-wf-restart-'));
  let server;
  let browser = null;
  try {
    await seedWaterfall(env, { count: 45 });
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const first = await browser.newPage();
    await first.goto(env.baseUrl);
    await expect(first.getByTestId('waterfall-page')).toHaveAttribute('data-wf-count', '40');
    const refreshed = first.waitForResponse((r) => r.url().endsWith('/api/waterfall/refresh'));
    await first.getByTestId('filter-mode').click(); // 真实控件：偏好落库 + 视图重建
    await refreshed;
    const saved = await (await first.request.get(`${env.baseUrl}/api/ui-prefs/waterfall_strict`)).json();
    expect(saved.value).toBe('strict'); // 前置事实：选择确已持久化
    await browser.close();
    browser = null;
    // 只复制本轮临时夹具库（非生产库），以该库启动真组合根新进程
    env.db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    fs.copyFileSync(path.join(env.dir, 'e2e.db'), path.join(dir, 'r275.db'));
    await env.close();
    server = await startMainServer(dir);
    // 全新浏览器、全新页面：只凭持久化的偏好恢复
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const next = await browser.newPage();
    const initial = next.waitForResponse((r) => new URL(r.url()).pathname === '/api/waterfall');
    await next.goto(server.baseUrl);
    const response = await initial;
    // 1.2-12：状态取根节点 data-wf-state（只读观测面），不回读组件实例。
    await next.waitForFunction(() => document.querySelector('[data-testid="waterfall-page"]')?.dataset.wfState === 'ready');
    // ① 首屏请求带着已保存的模式；② 控件选中态＝该值（不新增 data-value）；③ 首屏照常出料
    expect(new URL(response.url()).searchParams.get('strict')).toBe('strict');
    await expect(next.getByTestId('filter-mode')).toHaveAccessibleName('仅看未下载');
    await expect(next.getByTestId('waterfall-page')).toHaveAttribute('data-wf-count', '40');
    const reread = await (await next.request.get(`${server.baseUrl}/api/ui-prefs/waterfall_strict`)).json();
    expect(reread.value).toBe('strict'); // 恢复是读取，不改写持久值
  } finally {
    if (browser) await browser.close();
    await server?.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
