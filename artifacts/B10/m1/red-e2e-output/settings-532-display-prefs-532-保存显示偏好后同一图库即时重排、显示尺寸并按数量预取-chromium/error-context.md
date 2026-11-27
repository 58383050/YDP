# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: settings\532-display-prefs.spec.js >> 532 保存显示偏好后同一图库即时重排、显示尺寸并按数量预取
- Location: tests\e2e\settings\532-display-prefs.spec.js:4:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.selectOption: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByTestId('settings-drawer').getByTestId('waterfall_masonry_layout')

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - generic:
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
    - dialog "设置" [ref=e23]:
      - generic [ref=e25]:
        - generic [ref=e26]:
          - generic [ref=e27]: 设置
          - button "数据管理" [active] [ref=e28] [cursor=pointer]
          - button "日志" [ref=e29] [cursor=pointer]
          - button "关闭" [ref=e30] [cursor=pointer]
        - generic [ref=e31]:
          - generic [ref=e32]: 瀑布流列数（自动／固定）
          - generic [ref=e33]:
            - radio "自动（随窗口宽度）" [checked] [ref=e34]
            - generic [ref=e35]: 自动（随窗口宽度）
          - generic [ref=e36]:
            - radio "1 列" [ref=e37]
            - generic [ref=e38]: 1 列
          - generic [ref=e39]:
            - radio "2 列" [ref=e40]
            - generic [ref=e41]: 2 列
          - generic [ref=e42]:
            - radio "3 列" [ref=e43]
            - generic [ref=e44]: 3 列
          - generic [ref=e45]:
            - radio "4 列" [ref=e46]
            - generic [ref=e47]: 4 列
          - generic [ref=e48]:
            - radio "5 列" [ref=e49]
            - generic [ref=e50]: 5 列
          - generic [ref=e51]:
            - radio "6 列" [ref=e52]
            - generic [ref=e53]: 6 列
          - generic [ref=e54]:
            - radio "7 列" [ref=e55]
            - generic [ref=e56]: 7 列
          - generic [ref=e57]:
            - radio "8 列" [ref=e58]
            - generic [ref=e59]: 8 列
          - generic [ref=e60]:
            - radio "9 列" [ref=e61]
            - generic [ref=e62]: 9 列
          - generic [ref=e63]:
            - radio "10 列" [ref=e64]
            - generic [ref=e65]: 10 列
          - generic [ref=e66]:
            - radio "12 列" [ref=e67]
            - generic [ref=e68]: 12 列
          - generic [ref=e69]:
            - radio "14 列" [ref=e70]
            - generic [ref=e71]: 14 列
          - generic [ref=e72]:
            - radio "16 列" [ref=e73]
            - generic [ref=e74]: 16 列
          - generic [ref=e75]:
            - radio "18 列" [ref=e76]
            - generic [ref=e77]: 18 列
          - generic [ref=e78]:
            - radio "20 列" [ref=e79]
            - generic [ref=e80]: 20 列
          - button "保存列数" [ref=e82] [cursor=pointer]
        - generic [ref=e83]:
          - generic [ref=e84]: 高清临时预览缓存上限（MiB，按容量自动淘汰）
          - generic [ref=e85]:
            - generic [ref=e86]: 最大容量（MiB）
            - spinbutton "最大容量（MiB）" [ref=e87]: "128"
          - button "保存容量上限" [ref=e89] [cursor=pointer]
        - generic [ref=e90]:
          - generic [ref=e91]: 快捷键（冲突校验后生效）
          - generic [ref=e92]:
            - generic [ref=e93]: 侧栏全选当前结果
            - textbox "侧栏全选当前结果" [ref=e94]: Ctrl+A
          - generic [ref=e95]:
            - generic [ref=e96]: 页码上一页
            - textbox "页码上一页" [ref=e97]: ArrowUp
          - generic [ref=e98]:
            - generic [ref=e99]: 页码下一页
            - textbox "页码下一页" [ref=e100]: ArrowDown
          - generic [ref=e101]:
            - generic [ref=e102]: 页码光标左移
            - textbox "页码光标左移" [ref=e103]: ArrowLeft
          - generic [ref=e104]:
            - generic [ref=e105]: 页码光标右移
            - textbox "页码光标右移" [ref=e106]: ArrowRight
          - generic [ref=e107]:
            - generic [ref=e108]: 页码选中文字
            - textbox "页码选中文字" [ref=e109]: Ctrl+A
          - generic [ref=e110]:
            - generic [ref=e111]: 页码提交
            - textbox "页码提交" [ref=e112]: Enter
          - generic [ref=e113]:
            - generic [ref=e114]: 预览上一张
            - textbox "预览上一张" [ref=e115]: ArrowLeft
          - generic [ref=e116]:
            - generic [ref=e117]: 预览下一张
            - textbox "预览下一张" [ref=e118]: ArrowRight
          - generic [ref=e119]:
            - generic [ref=e120]: 关闭预览
            - textbox "关闭预览" [ref=e121]: Escape
          - button "保存键位" [ref=e123] [cursor=pointer]
  - main [ref=e124]:
    - generic [ref=e125]:
      - generic [ref=e127]:
        - generic [ref=e128]:
          - generic [ref=e129]: Y 100
          - generic [ref=e133]: Y 101
          - generic [ref=e137]: Y 102
          - generic [ref=e141]: Y 103
          - generic [ref=e145]: Y 104
          - generic [ref=e149]: Y 105
          - generic [ref=e153]: Y 106
          - generic [ref=e157]: Y 107
          - generic [ref=e161]: Y 108
          - generic [ref=e165]: Y 109
          - generic [ref=e169]: Y 110
          - generic [ref=e173]: Y 111
        - generic [ref=e177]:
          - button "严格" [ref=e178] [cursor=pointer]
          - button "宽松" [ref=e179] [cursor=pointer]
          - button "黑名单" [ref=e180] [cursor=pointer]
          - button "补回" [ref=e181] [cursor=pointer]
      - alert [ref=e182]: 连接异常，自动重连中
  - button "通知" [ref=e183] [cursor=pointer]
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';
  3  | 
  4  | test('532 保存显示偏好后同一图库即时重排、显示尺寸并按数量预取', async ({ page }) => {
  5  |   const env = await startWaterfallEnv();
  6  |   const errors = [];
  7  |   page.on('pageerror', (error) => errors.push(error.message));
  8  |   try {
  9  |     const { workIds } = await seedWaterfall(env);
  10 |     await page.goto(env.baseUrl);
  11 |     const waterfall = page.getByTestId('waterfall-page');
  12 |     const grid = page.getByTestId('waterfall-masonry');
  13 |     const cards = grid.locator('[data-work-id]');
  14 |     await expect(cards).toHaveCount(workIds.length);
  15 |     const order = await cards.evaluateAll((nodes) => nodes.map((node) => node.dataset.workId));
  16 |     const view = await waterfall.getAttribute('data-wf-view');
  17 |     const toggle = page.getByTestId('topbar-settings');
  18 |     const drawer = page.getByTestId('settings-drawer');
  19 |     await toggle.click();
  20 |     await expect(drawer.getByTestId('waterfall_justified_base_width')).toHaveCount(0);
> 21 |     await drawer.getByTestId('waterfall_masonry_layout').selectOption('justified');
     |                                                          ^ Error: locator.selectOption: Test timeout of 30000ms exceeded.
  22 |     await expect(drawer.getByTestId('columns-0')).toHaveCount(0);
  23 |     await drawer.getByTestId('waterfall_justified_base_width').fill('500');
  24 |     await drawer.getByTestId('waterfall_show_reso').check();
  25 |     await drawer.getByTestId('waterfall_thumb_sample').check();
  26 |     await drawer.getByTestId('waterfall_full_img_preload').check();
  27 |     await drawer.getByTestId('waterfall_preload_num').fill('2');
  28 |     await drawer.getByTestId('display-prefs-save').click();
  29 |     await expect(drawer.getByTestId('display-prefs-message')).toHaveText('显示偏好已保存');
  30 |     await page.screenshot({ path: 'artifacts/B10/m1/532-preferences.png' });
  31 |     await drawer.getByTestId('settings-close').click();
  32 |     await expect(grid).toHaveClass(/justified-container/);
  33 |     await expect(grid).toHaveCSS('--jstf-w', '500');
  34 |     await expect(cards.first().getByTestId('card-resolution')).toHaveText('800x600');
  35 |     await expect(waterfall).toHaveAttribute('data-wf-view', view);
  36 |     expect(await cards.evaluateAll((nodes) => nodes.map((node) => node.dataset.workId))).toEqual(order);
  37 |     await page.screenshot({ path: 'artifacts/B10/m1/532-justified.png' });
  38 | 
  39 |     const requested = [];
  40 |     page.on('request', (request) => {
  41 |       if (request.url().endsWith('/api/preview/prefetch')) requested.push(request.postDataJSON().workId);
  42 |     });
  43 |     await cards.first().getByTestId('card-cover').click();
  44 |     await expect(page.getByTestId('preview-dialog')).toBeVisible();
  45 |     await expect.poll(() => requested).toEqual(workIds.slice(1, 3));
  46 |     await page.screenshot({ path: 'artifacts/B10/m1/532-preview.png' });
  47 |     await page.keyboard.press('Escape');
  48 | 
  49 |     await page.reload();
  50 |     await expect(grid).toHaveCSS('--jstf-w', '500');
  51 |     await expect(cards.first().getByTestId('card-resolution')).toBeVisible();
  52 |     await toggle.click();
  53 |     await expect(drawer.getByTestId('waterfall_thumb_sample')).toBeChecked();
  54 |     await expect(drawer.getByTestId('waterfall_preload_num')).toHaveValue('2');
  55 |     expect(errors).toEqual([]);
  56 |   } finally {
  57 |     await env.close();
  58 |   }
  59 | });
  60 | 
```