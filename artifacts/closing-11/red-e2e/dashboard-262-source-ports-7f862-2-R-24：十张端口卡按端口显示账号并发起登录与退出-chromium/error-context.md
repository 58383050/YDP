# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard\262-source-ports-and-gallery-import.spec.js >> 262 / R-24：十张端口卡按端口显示账号并发起登录与退出
- Location: tests\e2e\dashboard\262-source-ports-and-gallery-import.spec.js:30:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('[data-port="7911"]').getByTestId('port-account')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('[data-port="7911"]').getByTestId('port-account') with timeout 5000ms
  - waiting for locator('[data-port="7911"]').getByTestId('port-account')

```

```yaml
- banner:
  - button "画师": ≡
  - searchbox "当前勾选画师"
  - button "下载"
  - button "仪表盘"
  - button "暗色"
  - button "全屏"
  - button "设置"
  - button "退出"
- main:
  - tablist:
    - tab "端口监控" [selected]
    - tab "抓取任务"
    - tab "抓取成果"
    - tab "运行状态"
  - button "代理入口 7911 待确认"
  - heading "网络状态" [level=3]
  - text: 当前未知 · 当前未知 当前节点未知 最后可靠观测 未知／未采集 代理入口 · 出口 IP 未知（未核验） 出口未核验
  - heading "抓取请求" [level=3]
  - text: 请求类型 未知／未采集 未知／未采集 （近5分钟） 在途 未知／未采集 · 排队 未知／未采集
  - heading "HTTP 错误与恢复" [level=3]
  - button "代理入口 7912 待确认"
  - heading "网络状态" [level=3]
  - text: 当前未知 · 当前未知 当前节点未知 最后可靠观测 未知／未采集 代理入口 · 出口 IP 未知（未核验） 出口未核验
  - heading "抓取请求" [level=3]
  - text: 请求类型 未知／未采集 未知／未采集 （近5分钟） 在途 未知／未采集 · 排队 未知／未采集
  - heading "HTTP 错误与恢复" [level=3]
  - button "代理入口 7913 待确认"
  - heading "网络状态" [level=3]
  - text: 当前未知 · 当前未知 当前节点未知 最后可靠观测 未知／未采集 代理入口 · 出口 IP 未知（未核验） 出口未核验
  - heading "抓取请求" [level=3]
  - text: 请求类型 未知／未采集 未知／未采集 （近5分钟） 在途 未知／未采集 · 排队 未知／未采集
  - heading "HTTP 错误与恢复" [level=3]
  - button "代理入口 7914 待确认"
  - heading "网络状态" [level=3]
  - text: 当前未知 · 当前未知 当前节点未知 最后可靠观测 未知／未采集 代理入口 · 出口 IP 未知（未核验） 出口未核验
  - heading "抓取请求" [level=3]
  - text: 请求类型 未知／未采集 未知／未采集 （近5分钟） 在途 未知／未采集 · 排队 未知／未采集
  - heading "HTTP 错误与恢复" [level=3]
  - button "代理入口 7915 待确认"
  - heading "网络状态" [level=3]
  - text: 当前未知 · 当前未知 当前节点未知 最后可靠观测 未知／未采集 代理入口 · 出口 IP 未知（未核验） 出口未核验
  - heading "抓取请求" [level=3]
  - text: 请求类型 未知／未采集 未知／未采集 （近5分钟） 在途 未知／未采集 · 排队 未知／未采集
  - heading "HTTP 错误与恢复" [level=3]
  - button "代理入口 7916 待确认"
  - heading "网络状态" [level=3]
  - text: 当前未知 · 当前未知 当前节点未知 最后可靠观测 未知／未采集 代理入口 · 出口 IP 未知（未核验） 出口未核验
  - heading "抓取请求" [level=3]
  - text: 请求类型 未知／未采集 未知／未采集 （近5分钟） 在途 未知／未采集 · 排队 未知／未采集
  - heading "HTTP 错误与恢复" [level=3]
  - button "代理入口 7917 待确认"
  - heading "网络状态" [level=3]
  - text: 当前未知 · 当前未知 当前节点未知 最后可靠观测 未知／未采集 代理入口 · 出口 IP 未知（未核验） 出口未核验
  - heading "抓取请求" [level=3]
  - text: 请求类型 未知／未采集 未知／未采集 （近5分钟） 在途 未知／未采集 · 排队 未知／未采集
  - heading "HTTP 错误与恢复" [level=3]
  - button "代理入口 7918 待确认"
  - heading "网络状态" [level=3]
  - text: 当前未知 · 当前未知 当前节点未知 最后可靠观测 未知／未采集 代理入口 · 出口 IP 未知（未核验） 出口未核验
  - heading "抓取请求" [level=3]
  - text: 请求类型 未知／未采集 未知／未采集 （近5分钟） 在途 未知／未采集 · 排队 未知／未采集
  - heading "HTTP 错误与恢复" [level=3]
  - heading "其他来源" [level=3]
  - button "D 代理入口 7907 待确认"
  - heading "网络状态" [level=3]
  - text: 当前未知 · D 当前未知 当前节点未知 最后可靠观测 未知／未采集 代理入口 · 出口 IP 未知（未核验） 出口未核验
  - heading "抓取请求" [level=3]
  - text: 请求类型 未知／未采集 未知／未采集 （近5分钟） 在途 未知／未采集 · 排队 未知／未采集
  - heading "HTTP 错误与恢复" [level=3]
  - button "Y 代理入口 8377 待确认"
  - heading "网络状态" [level=3]
  - text: 当前未知 · Y 当前未知 当前节点未知 最后可靠观测 未知／未采集 代理入口 · 出口 IP 未知（未核验） 出口未核验
  - heading "抓取请求" [level=3]
  - text: 请求类型 未知／未采集 未知／未采集 （近5分钟） 在途 未知／未采集 · 排队 未知／未采集
  - heading "HTTP 错误与恢复" [level=3]
  - alert: 连接异常，自动重连中
- button "通知"
```

# Test source

```ts
  1   | import fs from 'node:fs';
  2   | import path from 'node:path';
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
> 61  |     await expect(card).toBeVisible();
      |                        ^ Error: expect(locator).toBeVisible() failed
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
  85  | test('262 / R-24：生产组合根为十张卡返回实际未登录状态', async ({ page }, info) => {
  86  |   const root = info.outputPath('server');
  87  |   fs.mkdirSync(root, { recursive: true });
  88  |   const server = await startMainServer(root);
  89  |   try {
  90  |     await page.goto(`${server.baseUrl}/#/dashboard`);
  91  |     const ports = [7911, 7912, 7913, 7914, 7915, 7916, 7917, 7918, 7907, 8377];
  92  |     for (const port of ports) {
  93  |       const account = page.locator(`[data-port="${port}"]`).getByTestId('port-account');
  94  |       await expect(account).toContainText('尚未登录');
  95  |       await expect(account.getByRole('button', { name: '登录', exact: true })).toBeEnabled();
  96  |     }
  97  |   } finally {
  98  |     await page.close();
  99  |     await server.close();
  100 |   }
  101 | });
  102 | 
  103 | testWithLibrary('262：核验切换后刷新已打开的画师列表', async ({ page, env }, info) => {
  104 |   fs.mkdirSync(env.libRoot, { recursive: true });
  105 |   const target = path.join(path.dirname(env.libRoot), 'new-library');
  106 |   fs.mkdirSync(path.join(target, 'closing-nine-local'), { recursive: true });
  107 |   await page.route('**/api/backup/list', (route) => route.fulfill({ json: { items: [] } }));
  108 |   await page.goto(env.baseUrl);
  109 |   const artists = page.getByTestId('artist-panel');
  110 |   if (!(await artists.isVisible())) await page.getByTestId('panel-toggle').click();
  111 |   await expect(artists).toBeVisible();
  112 |   await expect(artists.getByText('closing-nine-local', { exact: true })).toHaveCount(0);
  113 | 
  114 |   await page.getByTestId('topbar-settings').click();
  115 |   await page.getByRole('button', { name: '数据管理', exact: true }).click();
  116 |   await page.getByRole('button', { name: '打开备份、恢复与图库管理' }).click();
  117 |   const migration = page.getByTestId('migration-panel');
  118 |   await migration.getByTestId('migration-target-gallery').fill(target);
  119 |   await migration.locator('input[name="migration-mode-gallery"][value="manual"]').check();
  120 |   await migration.getByTestId('migration-start').click();
  121 |   await expect(migration.getByTestId('migration-status')).toContainText('迁移完成');
  122 |   await expect(migration.getByTestId('migration-scan-result')).toContainText('新增 1，移除 0');
  123 |   await expect(migration.getByTestId('migration-current-gallery')).toHaveText(target);
  124 |   await migration.screenshot({ path: info.outputPath('gallery-switch.png') });
  125 |   await page.getByTestId('data-management-close').click();
  126 |   await page.keyboard.press('Escape');
  127 |   await expect(page.getByTestId('settings-extension')).toBeHidden();
  128 |   await page.getByTestId('settings-close').click();
  129 |   await expect(page.getByTestId('settings-drawer')).toBeHidden();
  130 |   await expect(artists.getByText('closing-nine-local', { exact: true })).toBeVisible();
  131 |   await artists.screenshot({ path: info.outputPath('imported-artist.png') });
  132 | });
  133 | 
```