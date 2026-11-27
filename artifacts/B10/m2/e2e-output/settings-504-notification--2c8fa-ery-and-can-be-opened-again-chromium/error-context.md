# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: settings\504-notification-account-tab.spec.js >> 504 A02 opens the account tab above the current gallery and can be opened again
- Location: tests\e2e\settings\504-notification-account-tab.spec.js:5:1

# Error details

```
Test timeout of 16000ms exceeded.
```

```
Error: locator.hover: Test timeout of 16000ms exceeded.
Call log:
  - waiting for getByTestId('notification-handle')
    - locator resolved to <button type="button" aria-label="通知" data-v-293d6c0d="" aria-expanded="false" class="nf__handle nf-btn" data-testid="notification-handle">…</button>
  - attempting hover action
    - waiting for element to be visible and stable
    - element is visible and stable
    - scrolling into view if needed
    - done scrolling
    - performing hover action
    - <html lang="zh-CN">…</html> intercepts pointer events
  - retrying hover action
    - waiting for element to be visible and stable
  - element was detached from the DOM, retrying

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - banner [ref=e4]:
    - generic [ref=e6]:
      - generic [ref=e7]:
        - generic [ref=e8]: 第 1 页
        - generic [ref=e9]:
          - generic [ref=e10]: 第
          - textbox "页码" [ref=e11]: "1"
          - generic [ref=e12]: / 1 页
        - generic [ref=e13]: 未设筛选
      - generic [ref=e15]:
        - button "画师" [ref=e16] [cursor=pointer]
        - button "下载" [ref=e17] [cursor=pointer]
        - button "S04" [ref=e18] [cursor=pointer]
        - button "暗色" [ref=e19] [cursor=pointer]
        - button "全屏" [ref=e20] [cursor=pointer]
        - button "设置" [ref=e21] [cursor=pointer]
        - button "退出" [ref=e22] [cursor=pointer]
  - main [ref=e23]:
    - generic [ref=e24]:
      - generic [ref=e26]:
        - generic [ref=e27]:
          - generic [ref=e28]: Y 100
          - generic [ref=e32]: Y 101
          - generic [ref=e36]: Y 102
        - generic [ref=e40]:
          - button "严格" [ref=e41] [cursor=pointer]
          - button "宽松" [ref=e42] [cursor=pointer]
          - button "黑名单" [ref=e43] [cursor=pointer]
          - button "补回" [ref=e44] [cursor=pointer]
      - alert [ref=e45]: 连接异常，自动重连中
  - complementary "通知" [ref=e46]:
    - generic [ref=e47]:
      - generic [ref=e48]: 通知
      - generic "相似度检索未完成任务：0" [ref=e49]: "0"
      - button "关闭" [ref=e50] [cursor=pointer]
    - generic [ref=e52]:
      - generic [ref=e53]: 重要
      - article [ref=e54]:
        - button "登录已失效，需要重新登录 P 平台 · 1970/1/1 08:00:00" [ref=e56] [cursor=pointer]:
          - generic [ref=e57]: 登录已失效，需要重新登录
          - generic [ref=e58]: P 平台 · 1970/1/1 08:00:00
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import { buildCards } from '../../../src/server/notifications/cards.js';
  3  | import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';
  4  | 
  5  | test('504 A02 opens the account tab above the current gallery and can be opened again', async ({ page }) => {
  6  |   const env = await startWaterfallEnv();
  7  |   try {
  8  |     await seedWaterfall(env, { count: 3 });
  9  |     const cards = buildCards({ loginLapses: [{ platform: 'P', at: 1 }] });
  10 |     await page.route('**/api/notifications', (route) => route.fulfill({ json: { runId: 'settings-test', cards } }));
  11 |     await page.route('**/api/platform/accounts', (route) => route.fulfill({ json: [] }));
  12 |     await page.goto(env.baseUrl);
  13 |     const gallery = page.getByTestId('waterfall-masonry');
  14 |     const card = gallery.locator('[data-work-id]').first();
  15 |     await expect(card).toBeVisible();
  16 |     const element = await card.elementHandle();
  17 |     for (let i = 0; i < 2; i += 1) {
> 18 |       await page.getByTestId('notification-handle').hover();
     |                                                     ^ Error: locator.hover: Test timeout of 16000ms exceeded.
  19 |       await page.locator('[data-code="A02"]').getByTestId('notification-main').click();
  20 |       await expect(page.getByRole('tab', { name: '平台账号管理' })).toHaveAttribute('aria-selected', 'true');
  21 |       expect(await element.evaluate((node) => node.isConnected)).toBe(true);
  22 |       await page.getByRole('button', { name: '关闭扩展设置' }).click();
  23 |       await expect(page.getByTestId('settings-drawer')).toHaveCount(0);
  24 |       await expect(card).toBeVisible();
  25 |       const panel = page.getByTestId('notification-panel');
  26 |       if (await panel.isVisible()) await panel.getByRole('button', { name: '关闭' }).click();
  27 |     }
  28 |     await expect(page).toHaveURL(env.baseUrl + '/');
  29 |   } finally {
  30 |     await page.close();
  31 |     await env.close();
  32 |   }
  33 | });
  34 | 
```