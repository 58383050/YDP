# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: settings\532-layout-remediation.spec.js >> 532 F04 样式变量直接驱动末行卡片的实测大小
- Location: tests\e2e\settings\532-layout-remediation.spec.js:44:1

# Error details

```
Error: expect(locator).toHaveCSS(expected) failed

Locator:  getByTestId('waterfall-masonry').locator('[data-work-id]').first()
Expected: "600px"
Received: "400px"
Timeout:  5000ms

Call log:
  - Expect "toHaveCSS" getByTestId('waterfall-masonry').locator('[data-work-id]').first() with timeout 5000ms
  - waiting for getByTestId('waterfall-masonry').locator('[data-work-id]').first()
    14 × locator resolved to <div data-work-id="1" data-v-ff68664c="" class="wf-grid__item" data-page-key="single" data-resolution="800x600" data-testid="waterfall-item-1">…</div>
       - unexpected value "400px"

```

```yaml
- text: Y 100
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';
  3  | 
  4  | test('532 F03 切到六列后原滚动锚点仍与视口相交', async ({ page }) => {
  5  |   const env = await startWaterfallEnv();
  6  |   try {
  7  |     await page.setViewportSize({ width: 1280, height: 720 });
  8  |     await seedWaterfall(env, { count: 40 });
  9  |     await page.goto(env.baseUrl);
  10 |     const grid = page.getByTestId('waterfall-masonry');
  11 |     const cards = grid.locator('[data-work-id]');
  12 |     await expect(cards).toHaveCount(40);
  13 |     await page.evaluate(() => window.scrollTo(0, 1600));
  14 |     await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(1600);
  15 |     const settings = page.getByTestId('topbar-settings');
  16 |     await expect(settings).not.toBeInViewport();
  17 |     await page.evaluate(() => window.scrollBy(0, -40));
  18 |     await expect(settings).toBeInViewport();
  19 |     const id = await cards.evaluateAll((nodes) => nodes.find((node) => {
  20 |       const { top, bottom } = node.getBoundingClientRect();
  21 |       return top < 0 && bottom > 0;
  22 |     }).getAttribute('data-testid'));
  23 |     const anchor = grid.getByTestId(id);
  24 |     await settings.click();
  25 |     const drawer = page.getByTestId('settings-drawer');
  26 |     if (await drawer.getByTestId('settings-columns').count()) await drawer.getByTestId('settings-columns').click();
  27 |     await page.getByTestId('columns-6').click();
  28 |     await drawer.getByTestId('columns-save').click();
  29 |     await expect(drawer.getByTestId('columns-message')).toHaveText('列数已保存');
  30 |     await expect(grid).toHaveCSS('grid-template-columns', /^(?:[\d.]+px ){5}[\d.]+px$/);
  31 |     await drawer.getByTestId('settings-close').click();
  32 |     await expect.poll(() => anchor.evaluate((element) => {
  33 |       const { top, bottom } = element.getBoundingClientRect();
  34 |       return bottom > 0 && top < innerHeight;
  35 |     })).toBe(true);
  36 |     await expect(anchor.getByTestId('waterfall-card')).toBeVisible();
  37 |     await page.screenshot({ path: 'artifacts/B10/m1/532-r1-six-columns.png' });
  38 |   } finally {
  39 |     await page.close();
  40 |     await env.close();
  41 |   }
  42 | });
  43 | 
  44 | test('532 F04 样式变量直接驱动末行卡片的实测大小', async ({ page }) => {
  45 |   const env = await startWaterfallEnv();
  46 |   try {
  47 |     await seedWaterfall(env, { count: 1 });
  48 |     for (const [key, value] of [['waterfall_masonry_layout', 'justified'], ['waterfall_justified_base_width', 300]]) {
  49 |       expect((await page.request.put(`${env.baseUrl}/api/ui-prefs/${key}`, { data: { value } })).ok()).toBe(true);
  50 |     }
  51 |     await page.goto(env.baseUrl);
  52 |     const grid = page.getByTestId('waterfall-masonry');
  53 |     await expect(grid).toHaveClass(/justified-container/);
  54 |     const card = grid.locator('[data-work-id]').first();
  55 |     await expect(card).toHaveCSS('width', '400px');
  56 |     await expect(card).toHaveCSS('height', '300px');
  57 |     await grid.evaluate((element) => element.style.setProperty('--jstf-w', '450'));
> 58 |     await expect(card).toHaveCSS('width', '600px');
     |                        ^ Error: expect(locator).toHaveCSS(expected) failed
  59 |     await expect(card).toHaveCSS('height', '450px');
  60 |   } finally {
  61 |     await page.close();
  62 |     await env.close();
  63 |   }
  64 | });
  65 | 
```