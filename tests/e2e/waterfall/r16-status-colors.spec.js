// R-16：下载状态角标三色——成功绿、失败红、过程中黄（入队中/排队中/下载中）。
// 任务态由服务端 download-states 出料；本用例经同一端点注入确定值，走真实
// SSE 订阅 → 状态同步 → 卡片角标渲染链，只替换服务端状态来源。
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createDownloadRepository } from '../../../src/server/download/repository.js';
import { listenFree } from '../../integration/_listen.js';
import { test, expect, shot } from '../fixtures/proof.js';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';

let env;

test.beforeAll(async () => {
  env = await startWaterfallEnv();
  await seedWaterfall(env, { count: 6 });
});

test.afterAll(async () => {
  await env.close();
});

function captureEventSource(page) {
  return page.addInitScript(() => {
    const Native = window.EventSource;
    window.EventSource = new Proxy(Native, {
      construct(target, args) {
        const source = new target(...args);
        window.__r275EventSource = source;
        return source;
      },
    });
  });
}

test('R-16 失败红/下载中与入队中黄：任务态角标按 data-status 取色', async ({ page }) => {
  await captureEventSource(page);
  await page.route('**/api/waterfall/download-states', async (route) => {
    const items = route.request().postDataJSON()?.items ?? [];
    const taskStates = ['failed', 'running', 'waiting'];
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        states: items.map((item, index) => ({
          workId: item.workId,
          pageKey: item.pageKey ?? null,
          taskState: taskStates[index % taskStates.length],
        })),
      }),
    });
  });

  await page.goto(env.baseUrl);
  await expect(page.getByTestId('waterfall-masonry')).toBeVisible();
  const items = page.locator('[data-testid^="waterfall-item-"]');
  await expect(items).toHaveCount(6);
  // 首连 open 与首屏取数可能竞争；再派发一次同一订阅口的下载变更事件。
  await page.evaluate(() => {
    window.__r275EventSource?.dispatchEvent(
      new MessageEvent('download-changed', { data: '{"kind":"changed"}' }),
    );
  });

  const failed = items.nth(0).getByTestId('card-status');
  await expect(failed).toHaveCSS('top', '4px');
  await expect(failed).toHaveCSS('left', '4px');
  await expect(failed).toHaveCSS('border-radius', '8px');
  await expect(failed).toHaveText('✘ 下载失败');
  await expect(failed).toHaveCSS('background-color', 'rgb(192, 57, 43)');

  const running = items.nth(1).getByTestId('card-status');
  await expect(running).toHaveText('下载中…');
  await expect(running).toHaveCSS('background-color', 'rgb(184, 134, 11)');

  const waiting = items.nth(2).getByTestId('card-status');
  await expect(waiting).toHaveText('等待自动重试…');
  await expect(waiting).toHaveCSS('background-color', 'rgb(184, 134, 11)');
});

const mainTest = test.extend({ failedDownload });

async function failedDownload({}, use) {
  const fixture = await startWaterfallEnv();
  let child;
  let baseUrl;
  try {
    const { artistId, workIds } = await seedWaterfall(fixture, { count: 3 });
    const workId = workIds[2];
    const downloads = createDownloadRepository(fixture.db);
    const now = Date.now();
    const task = downloads.createTask({
      artistId, workId, pageIndex: 0, url: 'http://127.0.0.1:9/image.png',
      ext: 'png', targetRelPath: 'artistA/102.png', runEpoch: 1, now,
    });
    downloads.recordFailure(task.id, now, 'fixture transfer failed');

    // 在临时根目录运行真实源码，独立使用本轮前端构建和临时库。
    const root = fixture.dir;
    fixture.db.prepare('VACUUM INTO ?').run(path.join(root, 'r275.db'));
    fs.cpSync(path.resolve('src'), path.join(root, 'src'), { recursive: true });
    fs.symlinkSync(path.resolve('node_modules'), path.join(root, 'node_modules'), 'junction');
    fs.mkdirSync(path.join(root, 'dist'));
    fs.symlinkSync(
      path.resolve(process.env.R275_E2E_WEB_ROOT ?? 'dist/web'), path.join(root, 'dist/web'), 'junction',
    );
    const reserve = http.createServer();
    const port = await listenFree(reserve);
    await new Promise((resolve) => reserve.close(resolve));
    baseUrl = `http://127.0.0.1:${port}`;
    child = spawn(process.execPath, ['src/server/main.js'], {
      cwd: root,
      env: {
        ...process.env,
        R275_DATA_DIR: root,
        R275_LIBRARY_ROOT: fixture.libRoot,
        R275_PLATFORM_BASE_URL: 'http://127.0.0.1:9',
        R275_PORT: String(port),
      },
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let startup = '';
    child.stdout.on('data', (chunk) => { startup += chunk; });
    child.stderr.on('data', (chunk) => { startup += chunk; });
    child.on('error', (error) => { startup += error.message; });
    await expect.poll(() => startup, { timeout: 15000 }).toContain(`R275 访问地址: ${baseUrl}/`);

    await use({ baseUrl, workId });
  } finally {
    if (child?.pid && child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit');
      if (baseUrl) await fetch(`${baseUrl}/api/exit`, { method: 'POST' }).catch(() => {});
      const timer = setTimeout(() => {
        if (child.exitCode === null && child.signalCode === null) child.kill();
      }, 3000);
      await exited;
      clearTimeout(timer);
    }
    await fixture.close();
  }
}

mainTest('R-16 真实 main.js 将库内失败任务投影为红色角标', async ({ page, failedDownload }) => {
  const { baseUrl, workId } = failedDownload;
  const projected = page.waitForResponse((response) => response.url() === baseUrl + '/api/waterfall/download-states');
  await page.goto(baseUrl);
  const response = await projected;
  expect(response.ok()).toBe(true);
  expect((await response.json()).states).toContainEqual(expect.objectContaining({ workId, taskState: 'failed' }));
  const badge = page.getByTestId('waterfall-item-' + workId).getByTestId('card-status');
  await expect(badge).toHaveText('✘ 下载失败');
  await expect(badge).toHaveCSS('background-color', 'rgb(192, 57, 43)');
});

mainTest('653 R-16 真实 main.js 切换宽松筛选重建后保留失败角标', async ({ page, failedDownload }, testInfo) => {
  const { baseUrl, workId } = failedDownload;
  await captureEventSource(page);
  await page.goto(baseUrl);
  const card = page.getByTestId('waterfall-item-' + workId);
  const badge = card.getByTestId('card-status');
  await expect(badge).toHaveText('✘ 下载失败');
  const capsule = page.getByTestId('filter-mode');
  const strictRefresh = page.waitForResponse((response) => response.url() === baseUrl + '/api/waterfall/refresh');
  await capsule.click();
  const { version: strictVersion } = await (await strictRefresh).json();
  await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-version', String(strictVersion));
  await expect(capsule).toHaveAccessibleName('仅看未下载');
  // 首屏经真实事件建立角标后断开 SSE，确保筛选本身同步状态。
  await page.evaluate(() => window.__r275EventSource.close());
  await shot(testInfo, page, 'before-filter');

  const refreshed = page.waitForResponse((response) => response.url() === baseUrl + '/api/waterfall/refresh');
  await capsule.click();
  const response = await refreshed;
  expect(response.ok()).toBe(true);
  const { version } = await response.json();
  await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-version', String(version));
  await expect(card).toBeVisible();
  await expect(badge).toHaveText('✘ 下载失败');
  await expect(badge).toHaveCSS('background-color', 'rgb(192, 57, 43)');
  await shot(testInfo, page, 'after-filter');
});
