import { test, expect } from '@playwright/test';
import { startWaterfallEnv } from '../fixtures/waterfall-env.js';
import { fakeProxyLine, startPlatformEnv } from '../../integration/platform/_fixture.js';
import { httpGet } from '../../../src/server/platform/http-get.js';

test('1098 / CLOSING-12: 7911 在 Node 403 时按受控浏览器的登录身份绑定', async ({ page, browser }, info) => {
  const cleanup = [];
  const hooks = { after: (fn) => cleanup.push(fn) };
  const proxy = await fakeProxyLine(hooks, { loopbackOnly: true });
  const nodeStatuses = [];
  const platform = await startPlatformEnv(hooks, {
    async browserLauncher({ loginUrl }) {
      const context = await browser.newContext();
      const login = await context.newPage();
      const cookies = async (url) => (await context.cookies(url)).map(({ name, value }) => `${name}=${value}`).join('; ');
      try {
        await login.goto(loginUrl);
      } catch (error) {
        await context.close();
        throw error;
      }
      return {
        cookies: () => cookies(new URL(loginUrl).origin),
        async readPixivHomepage(url) {
          const cookiesBefore = await cookies(url);
          const response = await login.goto(url);
          return {
            status: response.status(), url: response.url(), body: await response.text(),
            cookiesBefore, cookiesAfter: await cookies(response.url()),
          };
        },
        accountDetails: async () => null,
        close: () => context.close(),
      };
    },
    async request(url, { egress, headers, ...options }) {
      expect(egress).toEqual({ kind: 'port', port: 7911 });
      const response = await httpGet(url, {
        ...options,
        headers: { ...headers, 'x-test-client': 'node' },
        egress: { kind: 'proxy', url: proxy.url },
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
    await page.route(/\/api\/platform\/(?:ports\/7911\/account|login\/[^/]+)$/, async (route) => {
      const { pathname } = new URL(route.request().url());
      const response = await route.fetch({ url: new URL(pathname, platform.origin).href });
      await route.fulfill({ response });
    });
    platform.fakeP.state.homeForbidden = true;
    await page.goto(`${dashboard.baseUrl}/#/dashboard`);
    const card = page.locator('[data-port="7911"]').getByTestId('port-account');
    await expect(card).toContainText('尚未登录');
    await card.getByRole('button', { name: '登录', exact: true }).click();
    await expect(card.getByRole('status')).toContainText('代理端口会话校验被拒绝（HTTP 403）');
    await expect(card).toContainText('尚未登录');
    await expect(card.getByRole('button', { name: '退出', exact: true })).toBeDisabled();
    expect(proxy.state.connects + proxy.state.forward.length).toBeGreaterThan(0);
    const firstProbe = platform.fakeP.requests.filter(({ path }) => path === '/');
    expect(firstProbe.map(({ cookie }) => cookie)).toEqual(Array(2).fill('PHPSESSID=777_sid-ok-1'));
    await card.screenshot({ path: info.outputPath('7911-verification-forbidden.png') });

    platform.fakeP.state.homeForbidden = false;
    platform.fakeP.state.nodeHomeForbidden = true;
    await card.getByRole('button', { name: '登录', exact: true }).click();
    await expect(card).toContainText('pixiv-user');
    await expect(card.getByRole('status')).toHaveCount(0);
    expect(nodeStatuses).toEqual([403, 403]);
    expect(platform.fakeP.requests.filter(({ path }) => path === '/')).toHaveLength(4);
    await card.screenshot({ path: info.outputPath('7911-browser-session-bound.png') });
    await card.getByRole('button', { name: '退出', exact: true }).click();
    await expect(card).toContainText('尚未登录');
    expect(errors).toEqual([]);
  } finally {
    await page.close();
    await dashboard.close();
    for (const close of cleanup.reverse()) await close();
  }
});
