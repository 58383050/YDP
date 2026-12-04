# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard\262-source-ports-and-gallery-import.spec.js >> 654 / R-24：首次读取失败后在 7911 卡内重试并登录
- Location: tests\e2e\dashboard\262-source-ports-and-gallery-import.spec.js:85:1

# Error details

```
Error: expect(locator).not.toContainText(expected) failed

Locator: locator('[data-port="7911"]').getByTestId('port-account')
Expected substring: not "正在读取端口账号"
Received string: "正在读取端口账号登录退出端口账号操作失败（temporarily_unavailable）"
Timeout: 5000ms

Call log:
  - Expect "not toContainText" locator('[data-port="7911"]').getByTestId('port-account') with timeout 5000ms
  - waiting for locator('[data-port="7911"]').getByTestId('port-account')
    14 × locator resolved to <section aria-label="端口账号" data-v-93e89ecd="" data-v-47b428d3="" data-testid="port-account" class="port-account pc__account">…</section>
       - unexpected value "正在读取端口账号登录退出端口账号操作失败（temporarily_unavailable）"

```

```yaml
- region "端口账号":
  - text: 正在读取端口账号
  - button "登录" [disabled]
  - button "退出" [disabled]
  - status: 端口账号操作失败（temporarily_unavailable）
```

# Test source

```ts
  3   | import { test, expect } from '@playwright/test';
  4   | import { startWaterfallEnv } from '../fixtures/waterfall-env.js';
  5   | import { startMainServer } from '../fixtures/main-server.js';
  6   | 
  7   | const testWithLibrary = test.extend({
  8   |   env: async ({ page }, use) => {
  9   |     const env = await startWaterfallEnv();
  10  |     const errors = [];
  11  |     page.on('pageerror', (error) => errors.push(error.message));
  12  |     try {
  13  |       await use(env);
  14  |       expect(errors).toEqual([]);
  15  |     } finally {
  16  |       await page.close();
  17  |       await env.close();
  18  |     }
  19  |   },
  20  | });
  21  | 
  22  | testWithLibrary('262 / R-26：浏览器显示 D 7907 和 Y 8377', async ({ page, env }, info) => {
  23  |   await page.goto(`${env.baseUrl}/#/dashboard`);
  24  |   const cards = page.getByTestId('port-monitor-other').getByTestId('port-card');
  25  |   await expect(cards.getByTestId('port-card-title')).toHaveText([/D.*7907/, /Y.*8377/]);
  26  |   await expect(cards.getByTestId('port-card-status-dual')).toHaveText([/D 当前未知/, /Y 当前未知/]);
  27  |   await page.getByTestId('port-monitor-other').screenshot({ path: info.outputPath('source-ports.png') });
  28  | });
  29  | 
  30  | testWithLibrary('262 / R-24：十张端口卡按端口显示账号并发起登录与退出', async ({ page, env }, info) => {
  31  |   const sessions = new Set();
  32  |   const requests = [];
  33  |   await page.route('**/api/platform/login/port-7911', async (route) => {
  34  |     sessions.add('7911');
  35  |     await route.fulfill({ json: { status: 'success' } });
  36  |   });
  37  |   await page.route('**/api/platform/ports/*/account', async (route) => {
  38  |     const request = route.request();
  39  |     const port = new URL(request.url()).pathname.split('/')[4];
  40  |     switch (request.method()) {
  41  |       case 'POST':
  42  |         requests.push(['login', port]);
  43  |         if (port === '7911') return route.fulfill({ json: { status: 'awaiting', flowId: 'port-7911' } });
  44  |         sessions.add(port);
  45  |         return route.fulfill({ json: { status: 'success' } });
  46  |       case 'DELETE':
  47  |         requests.push(['logout', port]);
  48  |         sessions.delete(port);
  49  |         return route.fulfill({ json: { loggedOut: true } });
  50  |       default:
  51  |         return route.fulfill({ contentType: 'application/json', body: JSON.stringify(sessions.has(port)
  52  |           ? { name: `account-${port}`, email: `${port}@example.test` } : null) });
  53  |     }
  54  |   });
  55  |   await page.goto(`${env.baseUrl}/#/dashboard`);
  56  |   const ports = [7911, 7912, 7913, 7914, 7915, 7916, 7917, 7918, 7907, 8377];
  57  |   for (const port of ports) {
  58  |     const portCard = page.locator(`[data-port="${port}"]`);
  59  |     const head = portCard.getByTestId(`port-card-head-${port}`);
  60  |     const card = portCard.getByTestId('port-account');
  61  |     await expect(card).toBeVisible();
  62  |     await card.getByRole('button', { name: '登录', exact: true }).click();
  63  |     await expect(card).toContainText(`${port}@example.test`);
  64  |     await expect(card).toContainText(`account-${port}`);
  65  |     await expect(head).toHaveAttribute('aria-expanded', 'false');
  66  |     const titleBox = await portCard.getByTestId('port-card-title').boundingBox();
  67  |     const accountBox = await card.boundingBox();
  68  |     const badgeBox = await portCard.getByTestId(`port-card-status-${port}`).boundingBox();
  69  |     expect(accountBox.x).toBeGreaterThanOrEqual(titleBox.x + titleBox.width);
  70  |     expect(accountBox.x + accountBox.width).toBeLessThanOrEqual(badgeBox.x);
  71  |     expect(titleBox.y + titleBox.height / 2).toBeGreaterThan(accountBox.y);
  72  |     expect(titleBox.y + titleBox.height / 2).toBeLessThan(accountBox.y + accountBox.height);
  73  |     if ([7911, 7907, 8377].includes(port)) {
  74  |       await portCard.screenshot({ path: info.outputPath(`account-${port}.png`) });
  75  |     }
  76  |     await card.getByRole('button', { name: '重新登录', exact: true }).click();
  77  |     await expect(card.getByRole('button', { name: '重新登录', exact: true })).toBeEnabled();
  78  |     await expect(head).toHaveAttribute('aria-expanded', 'false');
  79  |     await card.getByRole('button', { name: '退出', exact: true }).click();
  80  |     await expect(card).toContainText('尚未登录');
  81  |   }
  82  |   expect(requests).toEqual(ports.flatMap((port) => [['login', String(port)], ['login', String(port)], ['logout', String(port)]]));
  83  | });
  84  | 
  85  | testWithLibrary('654 / R-24：首次读取失败后在 7911 卡内重试并登录', async ({ page, env }, info) => {
  86  |   const methods = [];
  87  |   let signedIn = false;
  88  |   await page.route('**/api/platform/ports/7911/account', (route) => {
  89  |     const method = route.request().method();
  90  |     methods.push(method);
  91  |     if (methods.length === 1) return route.fulfill({ status: 503, json: { error: 'temporarily_unavailable' } });
  92  |     if (method === 'POST') {
  93  |       signedIn = true;
  94  |       return route.fulfill({ json: { status: 'success' } });
  95  |     }
  96  |     return route.fulfill({ contentType: 'application/json', body: JSON.stringify(signedIn
  97  |       ? { accountUid: '9001', email: null, name: 'Pixiv Tester' } : null) });
  98  |   });
  99  |   await page.goto(`${env.baseUrl}/#/dashboard`);
  100 |   const port = page.locator('[data-port="7911"]');
  101 |   const card = port.getByTestId('port-account');
  102 |   await expect(card.getByRole('status')).toContainText('temporarily_unavailable');
> 103 |   await expect(card).not.toContainText('正在读取端口账号');
      |                          ^ Error: expect(locator).not.toContainText(expected) failed
  104 |   await card.screenshot({ path: info.outputPath('account-read-failed.png') });
  105 |   await card.getByRole('button', { name: '重试读取', exact: true }).click();
  106 |   await expect(card).toContainText('尚未登录');
  107 |   await card.getByRole('button', { name: '登录', exact: true }).click();
  108 |   await expect(card).toContainText('Pixiv Tester');
  109 |   await expect(card.getByRole('button', { name: '重新登录', exact: true })).toBeEnabled();
  110 |   await expect(port.getByTestId('port-card-head-7911')).toHaveAttribute('aria-expanded', 'false');
  111 |   expect(methods).toEqual(['GET', 'GET', 'POST', 'GET']);
  112 |   await card.screenshot({ path: info.outputPath('account-read-recovered.png') });
  113 | });
  114 | 
  115 | test('262 / R-24：生产组合根为十张卡返回实际未登录状态', async ({ page }, info) => {
  116 |   const root = info.outputPath('server');
  117 |   fs.mkdirSync(root, { recursive: true });
  118 |   const server = await startMainServer(root);
  119 |   try {
  120 |     await page.goto(`${server.baseUrl}/#/dashboard`);
  121 |     const ports = [7911, 7912, 7913, 7914, 7915, 7916, 7917, 7918, 7907, 8377];
  122 |     for (const port of ports) {
  123 |       const account = page.locator(`[data-port="${port}"]`).getByTestId('port-account');
  124 |       await expect(account).toContainText('尚未登录');
  125 |       await expect(account.getByRole('button', { name: '登录', exact: true })).toBeEnabled();
  126 |     }
  127 |   } finally {
  128 |     await page.close();
  129 |     await server.close();
  130 |   }
  131 | });
  132 | 
  133 | testWithLibrary('262：核验切换后刷新已打开的画师列表', async ({ page, env }, info) => {
  134 |   fs.mkdirSync(env.libRoot, { recursive: true });
  135 |   const target = path.join(path.dirname(env.libRoot), 'new-library');
  136 |   fs.mkdirSync(path.join(target, 'closing-nine-local'), { recursive: true });
  137 |   await page.route('**/api/backup/list', (route) => route.fulfill({ json: { items: [] } }));
  138 |   await page.goto(env.baseUrl);
  139 |   const artists = page.getByTestId('artist-panel');
  140 |   if (!(await artists.isVisible())) await page.getByTestId('panel-toggle').click();
  141 |   await expect(artists).toBeVisible();
  142 |   await expect(artists.getByText('closing-nine-local', { exact: true })).toHaveCount(0);
  143 | 
  144 |   await page.getByTestId('topbar-settings').click();
  145 |   await page.getByRole('button', { name: '数据管理', exact: true }).click();
  146 |   await page.getByRole('button', { name: '打开备份、恢复与图库管理' }).click();
  147 |   const migration = page.getByTestId('migration-panel');
  148 |   await migration.getByTestId('migration-target-gallery').fill(target);
  149 |   await migration.locator('input[name="migration-mode-gallery"][value="manual"]').check();
  150 |   await migration.getByTestId('migration-start').click();
  151 |   await expect(migration.getByTestId('migration-status')).toContainText('迁移完成');
  152 |   await expect(migration.getByTestId('migration-scan-result')).toContainText('新增 1，移除 0');
  153 |   await expect(migration.getByTestId('migration-current-gallery')).toHaveText(target);
  154 |   await migration.screenshot({ path: info.outputPath('gallery-switch.png') });
  155 |   await page.getByTestId('data-management-close').click();
  156 |   await page.keyboard.press('Escape');
  157 |   await expect(page.getByTestId('settings-extension')).toBeHidden();
  158 |   await page.getByTestId('settings-close').click();
  159 |   await expect(page.getByTestId('settings-drawer')).toBeHidden();
  160 |   await expect(artists.getByText('closing-nine-local', { exact: true })).toBeVisible();
  161 |   await artists.screenshot({ path: info.outputPath('imported-artist.png') });
  162 | });
  163 | 
```