// B04 M3 端口监控被动刷新（seq 218/272、§5.2 / §11 P9）：crawl-changed 是唯一事件类——
// 页面可见时重取对应只读 GET；页面不可见时暂停；恢复可见时取最新。不建第二套轮询/推送。
// 传输层用浏览器边界替身（假 EventSource）注入事件；重取、判定与渲染走真实页面代码，
// 载荷由 _port-payload.js 的 portView 同形提供（§14.3：只验结构与口径，不绑真实观测数值）。
import { test, expect } from '../fixtures/proof.js';
import { portView } from './_port-payload.js';

const BASE = 'http://127.0.0.1:15199';

function viewWithOk(ok) {
  return portView(7911, {
    window: {
      covered: true, ok, clientError: 0, serverError: 0,
      rateLimited: 0, networkError: 0, inFlight: 0, lastError: null,
    },
    run: { ok, '4xx': 0, '5xx': 0, '429': 0, network_error: 0, pending: 0 },
  });
}

// 只替换 SSE 传输：应用侧 addEventListener('crawl-changed') 与重取逻辑保持真实。
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    class FakeEventSource {
      constructor() {
        this.listeners = new Map();
        window.__fakeStream = this;
      }

      addEventListener(type, cb) {
        if (!this.listeners.has(type)) this.listeners.set(type, []);
        this.listeners.get(type).push(cb);
      }

      close() { this.listeners.clear(); }

      emit(type) {
        for (const cb of this.listeners.get(type) ?? []) cb({ type, data: '{}' });
      }
    }
    window.EventSource = FakeEventSource;
  });
});

test('218 页面可见时 crawl-changed 触发重取：只读 GET 重取并渲染最新观测', async ({ page }) => {
  let ok = 3;
  let fetches = 0;
  await page.route('**/api/dashboard/ports', (route) => {
    fetches += 1;
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ pixiv: [viewWithOk(ok)], other: [] }),
    });
  });
  await page.goto(`${BASE}/#/dashboard`);
  const card = page.locator('[data-testid="port-card"][data-port="7911"]');
  await expect(card.getByTestId('port-card-ok')).toContainText('3');
  const before = fetches;
  ok = 7;
  await page.evaluate(() => window.__fakeStream.emit('crawl-changed'));
  await expect(card.getByTestId('port-card-ok')).toContainText('7');
  expect(fetches).toBeGreaterThan(before);
});

test('218/272 不可见时暂停重取、恢复可见时取最新：变更不丢也不重复请求', async ({ page }) => {
  let ok = 3;
  let fetches = 0;
  await page.route('**/api/dashboard/ports', (route) => {
    fetches += 1;
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ pixiv: [viewWithOk(ok)], other: [] }),
    });
  });
  await page.goto(`${BASE}/#/dashboard`);
  const card = page.locator('[data-testid="port-card"][data-port="7911"]');
  await expect(card.getByTestId('port-card-ok')).toContainText('3');
  // 切到不可见：期间到达的 crawl-changed 不得触发重取。
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const hiddenFetches = fetches;
  ok = 9;
  await page.evaluate(() => window.__fakeStream.emit('crawl-changed'));
  await page.waitForTimeout(300);
  expect(fetches).toBe(hiddenFetches);
  await expect(card.getByTestId('port-card-ok')).toContainText('3');
  // 恢复可见：立即重取并渲染最新值（隐藏期间的变更不丢）。
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(card.getByTestId('port-card-ok')).toContainText('9');
  expect(fetches).toBeGreaterThan(hiddenFetches);
});
