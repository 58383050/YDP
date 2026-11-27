# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: settings\527-settings-drawer.spec.js >> 527 顶栏打开右侧临时抽屉，黑名单和日志入口实际可用
- Location: tests\e2e\settings\527-settings-drawer.spec.js:4:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByTestId('settings-drawer')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByTestId('settings-drawer') with timeout 5000ms
  - waiting for getByTestId('settings-drawer')

```

```yaml
- banner:
  - text: 第 1 页 第
  - textbox "页码": "1"
  - text: / 1 页 未设筛选
  - button "画师"
  - button "下载"
  - button "S04"
  - button "暗色"
  - button "全屏"
  - button "设置"
  - button "退出"
- dialog "设置":
  - text: 设置
  - button "数据管理"
  - button "日志"
  - button "关闭"
  - text: 瀑布流列数（自动／固定）
  - radio "自动（随窗口宽度）" [checked]
  - text: 自动（随窗口宽度）
  - radio "1 列"
  - text: 1 列
  - radio "2 列"
  - text: 2 列
  - radio "3 列"
  - text: 3 列
  - radio "4 列"
  - text: 4 列
  - radio "5 列"
  - text: 5 列
  - radio "6 列"
  - text: 6 列
  - radio "7 列"
  - text: 7 列
  - radio "8 列"
  - text: 8 列
  - radio "9 列"
  - text: 9 列
  - radio "10 列"
  - text: 10 列
  - radio "12 列"
  - text: 12 列
  - radio "14 列"
  - text: 14 列
  - radio "16 列"
  - text: 16 列
  - radio "18 列"
  - text: 18 列
  - radio "20 列"
  - text: 20 列
  - button "保存列数"
  - text: 高清临时预览缓存上限（MiB，按容量自动淘汰） 最大容量（MiB）
  - spinbutton "最大容量（MiB）": "128"
  - button "保存容量上限"
  - text: 快捷键（冲突校验后生效） 侧栏全选当前结果
  - textbox "侧栏全选当前结果": Ctrl+A
  - text: 页码上一页
  - textbox "页码上一页": ArrowUp
  - text: 页码下一页
  - textbox "页码下一页": ArrowDown
  - text: 页码光标左移
  - textbox "页码光标左移": ArrowLeft
  - text: 页码光标右移
  - textbox "页码光标右移": ArrowRight
  - text: 页码选中文字
  - textbox "页码选中文字": Ctrl+A
  - text: 页码提交
  - textbox "页码提交": Enter
  - text: 预览上一张
  - textbox "预览上一张": ArrowLeft
  - text: 预览下一张
  - textbox "预览下一张": ArrowRight
  - text: 关闭预览
  - textbox "关闭预览": Escape
  - button "保存键位"
- main:
  - text: 当前勾选画师暂无已发布作品
  - button "严格"
  - button "宽松"
  - button "黑名单"
  - button "补回"
  - alert: 连接异常，自动重连中
- button "通知"
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import { startWaterfallEnv } from '../fixtures/waterfall-env.js';
  3  | 
  4  | test('527 顶栏打开右侧临时抽屉，黑名单和日志入口实际可用', async ({ page }) => {
  5  |   const env = await startWaterfallEnv();
  6  |   const errors = [];
  7  |   page.on('pageerror', (error) => errors.push(error.message));
  8  |   try {
  9  |     await page.goto(env.baseUrl);
  10 |     const toggle = page.getByTestId('topbar-settings');
  11 |     const drawer = page.getByTestId('settings-drawer');
  12 |     await toggle.click();
> 13 |     await expect(drawer).toBeVisible();
     |                          ^ Error: expect(locator).toBeVisible() failed
  14 |     await expect(drawer).toHaveCSS('width', '400px');
  15 |     await expect(drawer).toHaveClass(/v-navigation-drawer--right/);
  16 |     await expect(drawer).toHaveClass(/v-navigation-drawer--temporary/);
  17 |     await expect(drawer.getByTestId('columns-0')).toBeVisible();
  18 |     await expect(drawer.getByTestId('binding-pageInput.prev')).toBeVisible();
  19 |     await page.screenshot({ path: 'artifacts/B10/m1/527-drawer.png' });
  20 |     await page.keyboard.press('Escape');
  21 |     await expect(drawer).toHaveCount(0);
  22 |     await toggle.click();
  23 |     await drawer.getByTestId('settings-blacklist').click();
  24 |     await expect(drawer).toHaveCount(0);
  25 |     await expect(page.getByTestId('blacklist-modal')).toBeVisible();
  26 |     await page.screenshot({ path: 'artifacts/B10/m1/527-blacklist.png' });
  27 |     await page.getByTestId('blacklist-close').click();
  28 |     await toggle.click();
  29 |     await drawer.getByTestId('logs-toggle').click();
  30 |     await expect(drawer).toHaveCount(0);
  31 |     await expect(page.locator('.logs-modal__dialog')).toBeVisible();
  32 |     await page.screenshot({ path: 'artifacts/B10/m1/527-logs.png' });
  33 |     expect(errors).toEqual([]);
  34 |   } finally {
  35 |     await env.close();
  36 |   }
  37 | });
  38 | 
```