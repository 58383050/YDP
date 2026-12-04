# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: platform-connection.spec.js >> 816 (1)(2)：断链时按钮不置灰仍可点；点击失败必须明示（非静默）
- Location: tests\e2e\platform-connection.spec.js:37:1

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: getByTestId('account-message')
Expected substring: "登录发起失败"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toContainText" getByTestId('account-message') with timeout 5000ms
  - waiting for getByTestId('account-message')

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
- dialog "扩展设置":
  - banner:
    - heading "扩展设置" [level=2]
    - button "关闭扩展设置": 关闭
  - tablist "扩展设置分区":
    - tab "平台账号管理" [selected]
    - tab "来源优先级"
    - tab "数据管理"
  - tabpanel "平台账号管理":
    - heading "已有账号" [level=2]
    - region "Pixiv":
      - heading "Pixiv" [level=3]
      - text: 尚未登录
    - region "Danbooru":
      - heading "Danbooru" [level=3]
      - text: 尚未登录
    - region "新账号登录":
      - heading "新账号登录" [level=2]
      - heading "Pixiv" [level=3]
      - text: Pixiv 校验代理
      - combobox "Pixiv 校验代理":
        - option "默认连接" [selected]
        - option "7911"
        - option "7912"
        - option "7913"
        - option "7914"
        - option "7915"
        - option "7916"
        - option "7917"
        - option "7918"
      - text: 仅用于导入后的 Cookie 在线校验。系统浏览器使用自身的网络设置。
      - button "Pixiv 浏览器登录"
      - paragraph: 在系统浏览器登录后，请选择 Cookie 文件或粘贴 Cookie，再点击「导入并校验」。
      - group: 如何复制 Cookie 登录后，在目标站点打开开发者工具的「网络」面板并刷新页面。选择一条发往该站点的请求，从「请求标头」复制 Cookie 的值，再回到这里粘贴。
      - form "Pixiv Cookie 导入":
        - textbox "Pixiv Cookie":
          - /placeholder: 粘贴 Pixiv Cookie
        - button "选择 Cookie 文件"
        - button "导入并校验" [disabled]
      - status: 登录操作失败：Failed to fetch
      - heading "Danbooru" [level=3]
      - text: Danbooru 校验代理
      - combobox "Danbooru 校验代理":
        - option "默认连接" [selected]
        - option "7907"
      - text: 仅用于导入后的 Cookie 在线校验。系统浏览器使用自身的网络设置。
      - button "Danbooru 浏览器登录"
      - paragraph: 在系统浏览器登录后，请选择 Cookie 文件或粘贴 Cookie，再点击「导入并校验」。
      - group: 如何复制 Cookie 登录后，在目标站点打开开发者工具的「网络」面板并刷新页面。选择一条发往该站点的请求，从「请求标头」复制 Cookie 的值，再回到这里粘贴。
      - form "Danbooru Cookie 导入":
        - textbox "Danbooru Cookie":
          - /placeholder: 粘贴 Danbooru Cookie
        - button "选择 Cookie 文件"
        - button "导入并校验" [disabled]
- main:
  - text: 瀑布流读取失败：HTTP 404
  - button "仅排除已下载"
- button "通知"
```

# Test source

```ts
  1  | // B02 M7 连接状态通道端到端验收（seq 815/816）。
  2  | // 进程内真实服务 + 真 UI（dist/web）；断链用 page.route 客户端拦截模拟（不杀真实服务进程）。
  3  | // 815 (1) 断链横幅可见且已渲染内容不清空；(2) 恢复自动消隐；
  4  | // 816 (1) 断链时按钮不置灰仍可点；(2) 点击失败必须明示；(3) 无指令队列（重连后无补发动作）。
  5  | import { platformTest as test, expect } from './settings/_extension-fixture.js';
  6  | import { startPlatformE2eEnv } from './fixtures/platform-env.js';
  7  | 
  8  | let env;
  9  | 
  10 | test.beforeAll(async () => {
  11 |   env = await startPlatformE2eEnv();
  12 | });
  13 | test.afterAll(async () => {
  14 |   await env.close();
  15 | });
  16 | 
  17 | test('815 (1)(2)：断链横幅可见、已渲染内容保留；恢复后自动消隐', async ({ page }) => {
  18 |   await page.goto(`${env.baseUrl}/#/settings/account`);
  19 |   const panel = page.getByTestId('account-panel');
  20 |   await expect(panel).toBeVisible();
  21 |   const emptyGroup = panel.getByRole('region', { name: 'Pixiv' });
  22 |   await expect(emptyGroup.getByText('尚未登录')).toBeVisible();
  23 | 
  24 |   await page.route('**/api/platform/connection', (route) => route.abort());
  25 |   // 首个轮询周期失败 → 横幅出现
  26 |   const banner = page.getByTestId('connection-banner');
  27 |   await expect(banner).toBeVisible({ timeout: 10000 });
  28 |   // 已渲染内容不被清空：面板与断链前同一文案仍在
  29 |   await expect(panel).toBeVisible();
  30 |   await expect(emptyGroup.getByText('尚未登录')).toBeVisible();
  31 | 
  32 |   // 恢复（解除拦截）→ 自动消隐，无需用户操作
  33 |   await page.unroute('**/api/platform/connection');
  34 |   await expect(banner).toBeHidden({ timeout: 10000 });
  35 | });
  36 | 
  37 | test('816 (1)(2)：断链时按钮不置灰仍可点；点击失败必须明示（非静默）', async ({ page }) => {
  38 |   await page.goto(`${env.baseUrl}/#/settings/account`);
  39 |   await expect(page.getByTestId('account-panel')).toBeVisible();
  40 | 
  41 |   await page.route('**/api/platform/connection', (route) => route.abort());
  42 |   await page.route('**/api/platform/login', (route) => route.abort());
  43 |   await expect(page.getByTestId('connection-banner')).toBeVisible({ timeout: 10000 });
  44 | 
  45 |   const btn = page.getByTestId('login-P');
  46 |   await expect(btn).toBeEnabled(); // 按钮不因连接状态置灰
  47 |   await btn.click();
  48 |   // 失败明示：可见失败反馈，请求未被假装成功
  49 |   await expect(page.getByTestId('account-login-group-P').getByTestId('browser-login-message'))
  50 |     .toContainText('登录操作失败', { timeout: 5000 });
  51 | 
  52 |   // 816 (3)：重连后不自动补发断网期间的点击——解除拦截后无 login 请求自发出现
  53 |   await page.unroute('**/api/platform/connection');
  54 |   await page.unroute('**/api/platform/login');
  55 |   await expect(page.getByTestId('connection-banner')).toBeHidden({ timeout: 10000 });
> 56 |   await expect(page.getByTestId('account-message')).toContainText('登录发起失败');
     |                                                     ^ Error: expect(locator).toContainText(expected) failed
  57 | });
  58 | 
```