import { test, expect } from '@playwright/test';
import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';

test('612 仅显示本图源画师主页，站名使用实际回链', async ({ page }) => {
  const env = await startWaterfallEnv();
  try {
    const { artistId, roundId, workIds } = await seedWaterfall(env, { count: 2 });
    env.identityRepo.addAccount({ artistId, platform: 'Y', accountUid: '123', displayName: 'y_artist' });
    env.identityRepo.addAccount({ artistId, platform: 'P', accountUid: '456', displayName: 'P name' });
    const post = env.seed.work({
      source: 'P', sourcePid: '1111', pages: [{ pageKey: 'p0' }],
      postedAt: 1700000000100, originUrl: 'https://www.pixiv.net/artworks/1111',
      tags: { tags: ['other_artist'], types: { other_artist: 'artist' } },
    });
    env.seed.release({ roundId, artistId, source: 'P', workId: post });
    await page.goto(env.baseUrl);
    for (const id of [workIds[0], post]) {
      await page.getByTestId('waterfall-item-' + id).getByTestId('card-cover').click();
      if (id === post) await expect(page.getByTestId('preview-source-work')).toHaveCount(0);
      else await expect(page.getByTestId('preview-source-work')).toHaveText('Yande.re');
      await expect(page.getByTestId('preview-post-page')).toHaveCount(0);
      await expect(page.locator('.img_detail_tag.tag_type_artist')).toHaveCount(1);
      const link = page.getByTestId('preview-artist');
      await expect(link).toHaveCount(1);
      await expect(link).toHaveText(id === post ? '[ 画师 ] P name' : '[ 画师 ] y_artist');
      await expect(link).toHaveAttribute('href', id === post
        ? 'https://www.pixiv.net/users/456/artworks' : 'https://yande.re/artist/show/123');
      await expect(link).toHaveAttribute('target', '_blank');
      await page.getByTestId('preview-close').click();
    }
  } finally {
    await page.close();
    await env.close();
  }
});
