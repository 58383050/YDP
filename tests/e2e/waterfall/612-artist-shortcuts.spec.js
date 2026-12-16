import { test, expect } from '@playwright/test';
import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';

test('612 Y 与 P 画师入口分别进入本地瀑布流和 Pixiv 作品页，站名使用实际回链', async ({ page }) => {
  const env = await startWaterfallEnv();
  try {
    const { artistId, roundId, workIds } = await seedWaterfall(env, { count: 2 });
    env.identityRepo.addAccount({ artistId, platform: 'Y', accountUid: '123', displayName: 'y_artist' });
    env.identityRepo.addAccount({ artistId, platform: 'P', accountUid: '456', displayName: 'P name' });
    const post = env.seed.work({
      source: 'P', sourcePid: '1111', pages: [{ pageKey: 'p0' }],
      postedAt: 1700000000100, originUrl: 'https://www.pixiv.net/artworks/1111',
    });
    env.seed.release({ roundId, artistId, source: 'P', workId: post });
    await page.goto(env.baseUrl);
    for (const [id, name] of [[workIds[0], 'Yande.re'], [post, 'Pixiv']]) {
      await page.getByTestId('waterfall-item-' + id).getByTestId('card-cover').click();
      await expect(page.getByTestId('preview-source-work')).toHaveText(name);
      const link = page.getByRole('link', { name: 'P name', exact: true });
      await expect(link).toHaveAttribute('href', 'https://www.pixiv.net/users/456/artworks');
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(page.getByTestId('preview-artist')).toHaveText('y_artist');
      if (id !== post) await page.getByTestId('preview-close').click();
    }
    const local = page.waitForRequest(req => {
      const url = new URL(req.url());
      return url.pathname === '/api/waterfall' && url.searchParams.get('artistId') === String(artistId);
    });
    await page.getByTestId('preview-artist').click();
    await local;
    await expect(page.getByTestId('preview-dialog')).toHaveCount(0);
  } finally {
    await page.close();
    await env.close();
  }
});
