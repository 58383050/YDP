import { test, expect } from '../fixtures/proof.js';
import { startWaterfallEnv, seedWaterfall, PNG_2PX } from '../fixtures/waterfall-env.js';

let env;
let workId;
test.beforeAll(async () => {
  env = await startWaterfallEnv();
  const { workIds } = await seedWaterfall(env);
  [workId] = workIds;
});
test.afterAll(async () => env.close());

test('622 / 749 失败占位区仍打开作品详情', async ({ page }) => {
  await page.route(`**/api/cover/${workId}**`, (route) =>
    route.fulfill({ status: 404, json: { error: 'cover_unavailable' } }));
  await page.goto(env.baseUrl);
  const card = page.getByTestId(`waterfall-item-${workId}`).getByTestId('waterfall-card');
  await expect(card.getByRole('button', { name: /封面加载失败.*重试/ })).toBeVisible();
  await card.getByTestId('card-cover').click({ position: { x: 8, y: 8 } });
  await expect(page.getByTestId('preview-dialog')).toBeVisible();
});

for (const recovery of ['点击重试', 'cover-ready']) {
  test(`622 封面失败在卡内提示，经${recovery}原位补齐`, async ({ page }) => {
    let available = false;
    let reads = 0;
    const failures = [];
    page.on('dialog', async (dialog) => {
      failures.push(dialog.message());
      await dialog.dismiss();
    });
    await page.route(`**/api/cover/${workId}**`, (route) => {
      reads += 1;
      return available
        ? route.fulfill({ contentType: 'image/png', body: PNG_2PX })
        : route.fulfill({ status: 404, json: { error: 'cover_unavailable' } });
    });
    const stream = page.waitForRequest((request) => request.url().endsWith('/api/artist-panel/stream'));
    await page.goto(env.baseUrl);
    await stream;
    const card = page.getByTestId(`waterfall-item-${workId}`).getByTestId('waterfall-card');
    const retry = card.getByRole('button', { name: /封面加载失败.*重试/ });
    await expect(retry).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const before = await card.boundingBox();
    const failedReads = reads;
    available = true;
    if (recovery === '点击重试') await retry.click();
    else env.coverReady({ workId, pageKey: null });
    await expect.poll(() => card.getByTestId('card-cover').evaluate((el) => el.naturalWidth)).toBe(2);
    await expect(retry).toHaveCount(0);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(failures).toEqual([]);
    expect(reads).toBe(failedReads + 1);
    expect(await card.boundingBox()).toEqual(before);
  });
}
