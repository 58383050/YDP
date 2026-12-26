import { expect, test } from '@playwright/test';
import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';

function candidateCards(candidates) {
  return candidates.map(({ id, preview }) => ({
    code: 'A04',
    zone: 'normal',
    label: '账号关联待确认',
    key: `A04:${id}`,
    count: 1,
    lastAt: null,
    state: null,
    target: { kind: 'binding-candidate', id, ...(preview && { preview }) },
    aggregate: false,
  }));
}

test('1098 an identity change shows A04 while the similarity reconnect read is still in flight', async ({ page }) => {
  const env = await startWaterfallEnv();
  const similarity = Promise.withResolvers();
  const started = Promise.withResolvers();
  try {
    await seedWaterfall(env, { count: 1 });
    let candidates = [];
    await page.route('**/api/notifications', (route) => route.fulfill({
      json: { runId: 'candidate-notices', cards: candidateCards(candidates) },
    }));
    await page.addInitScript(() => {
      const NativeEventSource = window.EventSource;
      window.EventSource = function (...args) {
        const stream = new NativeEventSource(...args);
        window.dispatchTestStreamEvent = (type, detail) =>
          stream.dispatchEvent(new MessageEvent(type, { data: JSON.stringify(detail) }));
        return stream;
      };
    });
    await page.goto(env.baseUrl);
    await expect(page.getByTestId('waterfall-masonry').locator('[data-work-id]').first()).toBeVisible();
    const handle = page.getByTestId('notification-handle');
    await handle.focus();
    await handle.press('Enter');
    await expect(page.getByTestId('notification-empty')).toBeVisible();

    await page.route('**/api/waterfall/similarity/round?*', async (route) => {
      started.resolve();
      await similarity.promise;
      await route.continue();
    });
    await page.evaluate(() => window.dispatchTestStreamEvent('open'));
    await started.promise;
    candidates = [{ id: 42 }];
    await page.evaluate(() => window.dispatchTestStreamEvent('identity-changed', { kind: 'identity' }));
    await expect(page.locator('[data-code="A04"]')).toContainText('候选 #42');
  } finally {
    similarity.resolve();
    await page.close();
    await env.close();
  }
});
