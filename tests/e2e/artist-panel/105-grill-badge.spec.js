import { test, expect, startM3Env, seedArtist } from '../fixtures/m5-env.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';

test('105 D004 冷启动提醒框按当前画师全部活动轮显示红色，完成后重读为绿色', async ({ page }) => {
  const env = await startM3Env();
  try {
    const { artistId } = await seedArtist(env, { name: 'scope' });
    env.identityRepo.setSelection(artistId, true);
    const { rounds, view } = createSimilarityStores(env.db);
    const start = relatedRoundId => rounds.startRound({ artistId, relatedRoundId, cards: [] }).roundId;
    const earlier = start(1);
    rounds.markCompleted({ roundId: start(2) });
    await page.route('**/api/notifications', route => route.fulfill({ json: { runId: 'current', cards: [] } }));
    await page.route('**/api/waterfall/similarity/round?*', route =>
      route.fulfill({ json: view.getLatestRound(artistId) }));
    await page.route('**/api/waterfall/similarity/rounds?*', route =>
      route.fulfill({ json: view.listCompletedRoundsAfter(artistId) }));
    const badge = page.getByTestId('notification-similarity-count');
    async function check(count, color) {
      await page.goto(env.baseUrl);
      await page.getByTestId('notification-handle').evaluate(button => button.click());
      await expect(badge).toBeVisible();
      await expect(badge).toHaveText(count);
      await expect(badge).toHaveCSS('background-color', color);
    }
    await check('1', 'rgb(255, 170, 174)');
    rounds.markCompleted({ roundId: earlier });
    await check('0', 'rgb(196, 255, 199)');
  } finally {
    await page.goto('about:blank');
    await env.close();
  }
});
