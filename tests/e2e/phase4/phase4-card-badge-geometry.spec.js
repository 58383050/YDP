import { test, expect } from '../fixtures/proof.js';
import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';

test('04-05 卡片状态角标位于左上，来源简称位于右上', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const env = await startWaterfallEnv();
  try {
    await seedWaterfall(env, { count: 6, linkLocalVersions: true, localOwned: 1 });
    const strict = await page.request.put(`${env.baseUrl}/api/ui-prefs/waterfall_strict`, {
      data: { value: 'strict' },
    });
    expect(strict.ok()).toBe(true);

    await page.goto(env.baseUrl);
    const card = page.locator('[data-testid^="waterfall-item-"]').first();
    const status = card.getByTestId('card-status');
    const source = card.getByTestId('card-source');
    await expect(card).toBeVisible();
    await expect(status).toBeVisible();
    await expect(source).toBeVisible();

    const boxes = await card.evaluate((node) => {
      const cardBox = node.getBoundingClientRect();
      const statusBox = node.querySelector('[data-testid="card-status"]').getBoundingClientRect();
      const sourceBox = node.querySelector('[data-testid="card-source"]').getBoundingClientRect();
      return {
        card: cardBox.toJSON(),
        status: statusBox.toJSON(),
        source: sourceBox.toJSON(),
      };
    });

    expect(boxes.status.left).toBeGreaterThanOrEqual(boxes.card.left);
    expect(boxes.status.left).toBeLessThan(boxes.card.left + boxes.card.width / 2);
    expect(boxes.status.top).toBeGreaterThanOrEqual(boxes.card.top);
    expect(boxes.status.top).toBeLessThan(boxes.card.top + boxes.card.height / 2);

    expect(boxes.source.right).toBeLessThanOrEqual(boxes.card.right);
    expect(boxes.source.left).toBeGreaterThan(boxes.card.left + boxes.card.width / 2);
    expect(boxes.source.top).toBeGreaterThanOrEqual(boxes.card.top);
    expect(boxes.source.top).toBeLessThan(boxes.card.top + boxes.card.height / 2);
    await expect(source).toHaveText(/^[A-Z]$/);
  } finally {
    await env.close();
  }
});
