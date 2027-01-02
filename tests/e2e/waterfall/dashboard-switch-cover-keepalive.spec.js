import { test, expect } from '@playwright/test';
import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';

test('切换仪表盘再关闭返回图库时保持瀑布流与封面存活，不重拉 /api/waterfall 与 /api/cover', async ({ page }) => {
  const env = await startWaterfallEnv();
  try {
    const { workIds } = await seedWaterfall(env, { count: 4 });
    let waterfallCalls = 0;
    let coverCalls = 0;
    page.on('request', (req) => {
      const url = new URL(req.url());
      if (url.pathname === '/api/waterfall') waterfallCalls += 1;
      if (url.pathname.startsWith('/api/cover/')) coverCalls += 1;
    });

    await page.goto(env.baseUrl);
    for (const id of workIds) {
      const cover = page.getByTestId(`waterfall-item-${id}`).locator('img[data-testid="card-cover"]');
      await expect(cover).toBeVisible();
      await expect(cover).toHaveAttribute('src', /^blob:/);
    }
    expect(waterfallCalls).toBe(1);
    const initialCovers = coverCalls;
    expect(initialCovers).toBeGreaterThanOrEqual(workIds.length);
    const initialSrcs = await Promise.all(
      workIds.map((id) => page.getByTestId(`waterfall-item-${id}`).locator('img[data-testid="card-cover"]').getAttribute('src')),
    );

    await page.getByTestId('dashboard-toggle').click();
    await expect(page.getByTestId('dashboard-page')).toBeVisible();
    await expect(page.getByTestId('port-monitor-page')).toBeVisible();

    await page.getByTestId('dashboard-toggle').click();
    await expect(page.getByTestId('waterfall-page')).toBeVisible();
    for (const [index, id] of workIds.entries()) {
      const cover = page.getByTestId(`waterfall-item-${id}`).locator('img[data-testid="card-cover"]');
      await expect(cover).toBeVisible();
      await expect(cover).toHaveAttribute('src', initialSrcs[index]);
    }
    await page.waitForTimeout(100);
    expect(waterfallCalls).toBe(1);
    expect(coverCalls).toBe(initialCovers);
  } finally {
    await page.close();
    await env.close();
  }
});

test('滚动后切仪表盘再返回图库，保持滚动位置且不销毁/重拉当前视口封面', async ({ page }) => {
  const env = await startWaterfallEnv();
  try {
    const { workIds } = await seedWaterfall(env, { count: 36 });
    let waterfallCalls = 0;
    let coverCalls = 0;
    page.on('request', (req) => {
      const url = new URL(req.url());
      if (url.pathname === '/api/waterfall') waterfallCalls += 1;
      if (url.pathname.startsWith('/api/cover/')) coverCalls += 1;
    });

    await page.setViewportSize({ width: 900, height: 600 });
    await page.goto(env.baseUrl);
    await expect(page.getByTestId('waterfall-masonry')).toBeVisible();

    // Scroll deep down so top cards are far out of viewport and bottom cards are visible.
    const scrolledY = await page.evaluate(() => {
      const target = Math.max(800, Math.floor(document.documentElement.scrollHeight - window.innerHeight - 100));
      window.scrollTo(0, target);
      return window.scrollY;
    });
    expect(scrolledY).toBeGreaterThan(400);

    // Wait for virtual scroll paint to mount visible cards at scrolled position.
    const readVisibleIds = () => page.evaluate(() => {
      const items = [...document.querySelectorAll('[data-work-id]')];
      return items
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.bottom > 0 && r.top < window.innerHeight;
        })
        .slice(0, 4)
        .map((el) => Number(el.getAttribute('data-work-id')));
    });
    await expect.poll(async () => (await readVisibleIds()).length).toBeGreaterThan(0);
    const targetIds = await readVisibleIds();
    for (const id of targetIds) {
      const cover = page.getByTestId(`waterfall-item-${id}`).locator('img[data-testid="card-cover"]');
      await expect(cover).toBeVisible();
      await expect(cover).toHaveAttribute('src', /^blob:/);
    }
    const srcsBefore = await Promise.all(
      targetIds.map((id) => page.getByTestId(`waterfall-item-${id}`).locator('img[data-testid="card-cover"]').getAttribute('src')),
    );
    const coversBeforeSwitch = coverCalls;

    await page.mouse.move(200, 4);
    await expect(page.getByTestId('dashboard-toggle')).toBeInViewport();
    await page.getByTestId('dashboard-toggle').click();
    await expect(page.getByTestId('dashboard-page')).toBeVisible();
    await page.getByTestId('dashboard-toggle').click();
    await expect(page.getByTestId('waterfall-page')).toBeVisible();
    await page.waitForTimeout(200);

    const restoredY = await page.evaluate(() => window.scrollY);
    expect(Math.abs(restoredY - scrolledY)).toBeLessThan(80);
    for (const [index, id] of targetIds.entries()) {
      const cover = page.getByTestId(`waterfall-item-${id}`).locator('img[data-testid="card-cover"]');
      await expect(cover).toBeVisible();
      await expect(cover).toHaveAttribute('src', srcsBefore[index]);
    }
    expect(waterfallCalls).toBe(1);
    expect(coverCalls).toBe(coversBeforeSwitch);
  } finally {
    await page.close();
    await env.close();
  }
});
