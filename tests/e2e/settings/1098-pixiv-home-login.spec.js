import { platformTest as test, expect } from './_extension-fixture.js';
import { startPlatformE2eEnv } from '../fixtures/platform-env.js';
import { shot } from '../fixtures/proof.js';

test('1098 受控 Chrome 停在 Pixiv 首页，慢登录仍显示已保存', async ({ browser, page }) => {
  test.setTimeout(45_000);
  const loginContext = await browser.newContext();
  const loginPage = await loginContext.newPage();
  const env = await startPlatformE2eEnv({
    browserLauncher: async ({ loginUrl }) => {
      await loginPage.goto(loginUrl);
      return {
        async cookies() {
          return (await loginContext.cookies(loginUrl)).map(({ name, value }) => `${name}=${value}`).join('; ');
        },
        close: () => loginContext.close(),
      };
    },
  });
  try {
    env.fakeP.state.homeAfterLogin = true;
    env.fakeP.state.mode = 'nologin';

    let pendingPolls = 0;
    page.on('response', (reply) => {
      if (reply.ok() && /\/api\/platform\/login\/login-/.test(reply.url())) pendingPolls += 1;
    });
    await page.goto(`${env.baseUrl}/#/settings/account`);
    await page.getByTestId('login-P').click();
    const feedback = page.getByTestId('account-message');
    await expect(feedback).toContainText('请在受控浏览器窗口完成登录');
    await expect.poll(() => env.fakeP.requests.filter(({ path, cookie }) => path === '/' && cookie).length)
      .toBeGreaterThan(1);
    await expect(loginPage).toHaveURL(`${env.fakeP.origin}/`);

    // The page's former 41 × 500 ms deadline would abandon the active flow here.
    await expect.poll(() => pendingPolls, { timeout: 28_000 }).toBeGreaterThanOrEqual(42);
    await expect(feedback).toContainText('请在受控浏览器窗口完成登录');

    env.fakeP.state.mode = 'ok';
    await expect(feedback).toHaveText('登录成功，会话已保存');
    await expect(page.getByTestId('account-uid-P')).toHaveText('777');
  } finally {
    await env.close();
    await loginContext.close();
  }
});

test('1098 并发登录：Danbooru 等待期间 Pixiv 的结果仍显示，两边均能完成', async ({ page }, info) => {
  const env = await startPlatformE2eEnv();
  try {
    env.fakeP.state.mode = 'nologin';
    env.fakeD.state.mode = 'nologin';
    await page.goto(`${env.baseUrl}/#/settings/account`);
    const firstPoll = page.waitForResponse((reply) => (
      reply.ok() && /\/api\/platform\/login\/login-/.test(reply.url())
    ));
    await page.getByTestId('login-P').click();
    await firstPoll;
    const feedback = page.getByTestId('account-message');
    await expect(feedback).toContainText('请在受控浏览器窗口完成登录');
    await shot(info, page, 'pixiv-awaiting');

    await page.getByTestId('login-D').click();
    await expect.poll(() => env.fakeD.requests.some(({ path }) => path === '/profile.json')).toBe(true);
    await expect(feedback).toContainText('请在受控浏览器窗口完成登录');
    await shot(info, page, 'both-awaiting');

    env.fakeP.state.mode = 'ok';
    await expect(page.getByTestId('account-uid-P')).toHaveText('777');
    await expect(page.getByTestId('account-uid-D')).toHaveCount(0);
    await expect(feedback).toHaveText('登录成功，会话已保存');
    await shot(info, page, 'pixiv-saved');

    env.fakeD.state.mode = 'ok';
    await expect(page.getByTestId('account-uid-D')).toHaveText('d1');
    await expect(page.getByTestId('account-uid-P')).toHaveText('777');
  } finally {
    await env.close();
  }
});
