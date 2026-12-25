import http from 'node:http';
import { test, expect } from '@playwright/test';
import { startWaterfallEnv } from '../fixtures/waterfall-env.js';
import { fakeProxyLine, startPlatformEnv } from '../../integration/platform/_fixture.js';

function proxyHttpGet(targetUrl, { headers = {}, proxyUrl } = {}) {
  return new Promise((resolve, reject) => {
    const target = new URL(targetUrl);
    const proxy = new URL(proxyUrl);
    const req = http.request({
      host: proxy.hostname,
      port: Number(proxy.port),
      method: 'GET',
      path: target.href,
      headers: { host: target.host, ...headers },
    }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        resolve({
          status: res.statusCode ?? 0,
          body: Buffer.concat(chunks).toString('utf8'),
          headers: {
            contentType: res.headers['content-type'],
            'cf-mitigated': res.headers['cf-mitigated'],
          },
        });
      });
    });
    req.on('error', reject);
    req.end();
  });
}

test('1098 / CLOSING-12: 7911 系统浏览器登录、复制重开、403 后手动重试绑定', async ({ page, context }, info) => {
  const cleanup = [];
  const hooks = { after: (fn) => cleanup.push(fn) };
  const proxy = await fakeProxyLine(hooks, { loopbackOnly: true });
  const nodeStatuses = [];
  const opened = [];
  const platform = await startPlatformEnv(hooks, {
    openBrowser: (url) => opened.push(url),
    async request(url, { egress, headers, ...options }) {
      expect(egress).toEqual({ kind: 'port', port: 7911 });
      const response = await proxyHttpGet(url, {
        ...options,
        headers: { ...headers, 'x-test-client': 'node' },
        proxyUrl: proxy.url,
      });
      nodeStatuses.push(response.status);
      return response;
    },
  });
  hooks.after(() => platform.login.shutdown());
  const dashboard = await startWaterfallEnv();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await page.route((url) => /^\/api\/platform\/(?:port-accounts|ports\/7911\/account|login|login\/[^/]+(?:\/reopen)?)$/.test(url.pathname), async (route) => {
      const { pathname, search } = new URL(route.request().url());
      const response = await route.fetch({ url: new URL(pathname + search, platform.origin).href });
      await route.fulfill({ response });
    });
    platform.fakeP.state.homeForbidden = true;
    await page.goto(`${dashboard.baseUrl}/#/dashboard`);
    const card = page.locator('[data-port="7911"]').getByTestId('port-account');
    await expect(card).toContainText('尚未登录');
    await card.getByRole('button', { name: '登录', exact: true }).click();
    const loginUrl = platform.fakeP.origin + '/login.php';
    await expect(card.getByText(loginUrl, { exact: true })).toBeVisible();
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: dashboard.baseUrl });
    await card.getByRole('button', { name: '复制链接' }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(loginUrl);
    await card.getByRole('button', { name: '重新打开' }).click();
    await expect.poll(() => opened.length).toBe(2);
    const cookie = card.getByLabel('Pixiv Cookie', { exact: true });
    await cookie.fill('PHPSESSID=777_sid-ok-1');
    await card.getByRole('button', { name: '导入并校验' }).click();
    await expect(card.getByText('导入失败：平台拒绝会话校验（HTTP 403）')).toBeVisible();
    await expect(card).toContainText('尚未登录');
    expect(proxy.state.connects + proxy.state.forward.length).toBeGreaterThan(0);
    await card.screenshot({ path: info.outputPath('7911-verification-forbidden.png') });

    platform.fakeP.state.homeForbidden = false;
    await card.getByRole('button', { name: '导入并校验' }).click();
    await expect(card).toContainText('pixiv-user');
    expect(nodeStatuses).toEqual([403, 200]);
    await card.screenshot({ path: info.outputPath('7911-browser-session-bound.png') });
    await card.getByRole('button', { name: '解绑', exact: true }).click();
    await expect(card).toContainText('尚未登录');
    expect(errors).toEqual([]);
  } finally {
    await page.close();
    await dashboard.close();
    for (const close of cleanup.reverse()) await close();
  }
});
