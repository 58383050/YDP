import { test, expect } from '@playwright/test';
import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';

test('532 F03 切到六列后原滚动锚点仍与视口相交', async ({ page }) => {
  const env = await startWaterfallEnv();
  try {
    await page.setViewportSize({ width: 1280, height: 720 });
    await seedWaterfall(env, { count: 40 });
    await page.goto(env.baseUrl);
    const grid = page.getByTestId('waterfall-masonry');
    const cards = grid.locator('[data-work-id]');
    await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-count', '40');
    await expect(cards.first()).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 1600));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(1600);
    const settings = page.getByTestId('topbar-settings');
    await expect(settings).not.toBeInViewport();
    await page.evaluate(() => window.scrollBy(0, -40));
    await expect(settings).toBeInViewport();
    const id = await cards.evaluateAll((nodes) => nodes.find((node) => {
      const { top, bottom } = node.getBoundingClientRect();
      return top < 0 && bottom > 0;
    }).getAttribute('data-testid'));
    const anchor = grid.getByTestId(id);
    await settings.click();
    const drawer = page.getByTestId('settings-drawer');
    await drawer.getByTestId('settings-columns').getByRole('button').click();
    await page.getByRole('option', { name: '6 列', exact: true }).click();
    await expect(drawer.getByTestId('columns-message')).toHaveText('列数已保存');
    await expect(grid).toHaveCSS('grid-template-columns', /^(?:[\d.]+px ){5}[\d.]+px$/);
    await drawer.getByTestId('settings-close').click();
    await expect.poll(() => anchor.evaluate((element) => {
      const { top, bottom } = element.getBoundingClientRect();
      return bottom > 0 && top < innerHeight;
    })).toBe(true);
    await expect(anchor.getByTestId('waterfall-card')).toBeVisible();
    await page.screenshot({ path: 'artifacts/B10/m1/532-r1-six-columns.png' });
  } finally {
    await page.close();
    await env.close();
  }
});

test('532 F04 样式变量直接驱动末行卡片的实测大小', async ({ page }) => {
  const env = await startWaterfallEnv();
  try {
    await seedWaterfall(env, { count: 1 });
    for (const [key, value] of [['waterfall_masonry_layout', 'justified'], ['waterfall_justified_base_width', 300]]) {
      expect((await page.request.put(`${env.baseUrl}/api/ui-prefs/${key}`, { data: { value } })).ok()).toBe(true);
    }
    await page.goto(env.baseUrl);
    const grid = page.getByTestId('waterfall-masonry');
    await expect(grid).toHaveClass(/justified-container/);
    const card = grid.locator('[data-work-id]').first();
    await expect(card).toHaveCSS('width', '400px');
    await expect(card).toHaveCSS('height', '300px');
    await grid.evaluate((element) => element.style.setProperty('--jstf-w', '450'));
    await expect(card).toHaveCSS('width', '600px');
    await expect(card).toHaveCSS('height', '450px');
  } finally {
    await page.close();
    await env.close();
  }
});
