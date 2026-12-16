import { test, expect } from '@playwright/test';
import { startPlatformE2eEnv } from '../fixtures/platform-env.js';

let env;
const opened = [];
test.beforeAll(async () => {
  env = await startPlatformE2eEnv({ openBrowser: async url => { opened.push(url); }, probe: async ({ platform, auth }) => {
    if (platform === 'TWITTER') return auth.cookies.auth_token === 'synthetic' ? 'valid' : 'lapsed';
    const expected = platform === 'G' ? ['2114945', '2114954'] : ['7182005'];
    return expected.includes(auth['user-id']) && auth['api-key'] === 'synthetic' ? 'valid' : 'lapsed';
  } });
});
test.afterAll(async () => env.close());

test('1098 sorted sites, login recommendations and private opener follow selection', async ({ page }) => {
  await page.goto(`${env.baseUrl}/#/settings/account`);
  const selector = page.getByLabel('导入平台');
  await expect(selector.locator('option')).toHaveCount(16);
  const names = await selector.locator('option').allTextContents();
  expect(names).toEqual([...names].sort((left, right) => left.localeCompare(right, 'en')));
  expect(names.some(name => name.includes('推荐登录'))).toBeTruthy();
  for (const [site, host] of Object.entries({ G: 'gelbooru.com', WEIBO: 'passport.weibo.com', R34: 'rule34.xxx',
    ARTSTATION: 'www.artstation.com', BLUESKY: 'bsky.app', BILIBILI: 'passport.bilibili.com', DEVIANTART: 'www.deviantart.com',
    LOFTER: 'www.lofter.com', MISSKEY: 'misskey.io', NEWGROUNDS: 'www.newgrounds.com', PAWOO: 'pawoo.net',
    SKEB: 'skeb.jp', TUMBLR: 'www.tumblr.com', TWITTER: 'x.com' })) {
    await selector.selectOption(site);
    const login = page.getByRole('button', { name: '登录', exact: true });
    expect((await login.boundingBox()).x).toBeGreaterThan((await selector.boundingBox()).x);
    await login.click();
    await expect.poll(() => opened.at(-1) && new URL(opened.at(-1)).hostname).toBe(host);
    expect(new URL(opened.at(-1)).protocol).toBe('https:');
  }
});

test('1098 domestic account binds and releases the displayed direct route', async ({ page }) => {
  await page.goto(`${env.baseUrl}/#/settings/account`);
  const panel = page.getByTestId('account-panel');
  await panel.getByLabel('导入平台').selectOption('BILIBILI');
  await panel.getByLabel('账号标识', { exact: true }).fill('fixture-direct');
  await panel.getByLabel('登录凭证').fill('session=synthetic');
  await panel.getByText('保存凭证').click();
  const row = panel.getByTestId('account-row').filter({ hasText: 'fixture-direct' });
  await row.getByText('端口绑定').click();
  await expect(row.getByLabel('已有端口').locator('option')).toHaveText(['直连 (direct)']);
  await row.getByRole('button', { name: '绑定', exact: true }).click();
  await row.getByText('解绑 直连 (direct)').click();
  await expect(row.getByRole('status')).toHaveText('已解绑端口 直连 (direct)');
  page.once('dialog', dialog => dialog.accept());
  await row.getByText('删除', { exact: true }).click();
  await expect(row).toHaveCount(0);
});

test('1098 save and verify multiple native Booru accounts', async ({ page }) => {
  await page.goto(env.baseUrl);
  await page.getByTestId('topbar-settings').click();
  await page.getByRole('button', { name: '平台账号管理', exact: true }).click();
  const panel = page.getByTestId('account-panel');
  for (const [site, uid] of [['G','2114945'],['G','2114954'],['R34','7182005']]) {
    await panel.getByLabel('导入平台').selectOption(site);
    await panel.getByLabel('登录凭证').fill(site === 'G'
      ? 'https://gelbooru.com/index.php?page=dapi&api_key=synthetic&user_id=' + uid
      : '&api_key=synthetic&user_id=' + uid);
    await panel.getByText('保存凭证').click();
    const row = panel.locator('.gallery-row').filter({ hasText: uid });
    await row.getByText('校验', { exact: true }).click();
    await expect(row.getByText('登录有效')).toBeVisible();
  }
  await expect(panel.getByTestId('account-list').getByTestId('account-row')).toHaveCount(3);
  const account = panel.locator('.gallery-row').filter({ hasText: '2114945' });
  await account.getByText('端口绑定').click();
  await expect(account.getByLabel('已有端口').locator('option')).toHaveText(['7897']);
  await account.getByText('新建端口').click();
  await account.getByLabel('新端口号').fill('17999');
  await account.getByText('新建并绑定').click();
  await expect(account.getByText('解绑 17999')).toBeVisible();
  const other = panel.locator('.gallery-row').filter({ hasText: '7182005' });
  await other.getByText('端口绑定').click();
  await expect(other.getByLabel('已有端口').locator('option')).toHaveText(['7897']);
  for (const row of (await panel.locator('.gallery-row').all()).reverse()) {
    page.once('dialog', dialog => dialog.accept());
    await row.getByText('删除', { exact: true }).click();
    await expect(row).toHaveCount(0);
  }
});

test('1098 import a scoped Netscape file, pause, resume and remove', async ({ page }) => {
  await page.goto(env.baseUrl);
  await page.getByTestId('topbar-settings').click();
  await page.getByRole('button', { name: '平台账号管理', exact: true }).click();
  const panel = page.getByTestId('account-panel');
  await panel.getByLabel('导入平台').selectOption('TWITTER');
  await panel.getByLabel('账号标识', { exact: true }).fill('fixture-account');
  await panel.getByTestId('gallery-accounts').locator('input[type=file]').setInputFiles({ name: 'cookies.txt', mimeType: 'text/plain',
    buffer: Buffer.from('.x.com\tTRUE\t/\tTRUE\t0\tauth_token\tsynthetic') });
  await panel.getByText('保存凭证').click();
  await expect(panel.getByText('fixture-account')).toBeVisible();
  await panel.getByText('校验', { exact:true }).click();
  await expect(panel.getByText('登录有效')).toBeVisible();
  await panel.getByText('停用', { exact:true }).click();
  await panel.getByText('启用', { exact:true }).click();
  await expect(panel.getByText('停用', { exact:true })).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await panel.getByText('删除', { exact:true }).click();
  await expect(panel.getByText('fixture-account')).toHaveCount(0);
});
