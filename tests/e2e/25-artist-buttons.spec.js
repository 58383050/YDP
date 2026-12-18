import { test, expect } from '@playwright/test';
import { startM3Env } from './fixtures/m3-env.js';

test('25 已绑定 P 在画师行显示，Y/D 左键各打开对应画师页', async ({ page, context }) => {
  const env = await startM3Env();
  try {
    const repo = env.identityRepo;
    const artistId = repo.createArtist({ status: 'confirmed' });
    const button = (platform, accountUid) => {
      const id = repo.addAccount({ artistId, platform, accountUid, displayName: 'sample' });
      return page.getByTestId(`account-button-${id}`);
    };
    const p = button('P', '123');
    const y = button('Y', '37633');
    const d = button('D', '237869');
    await context.route('https://**/*', (route) => route.fulfill({ contentType: 'text/html', body: 'artist' }));
    await page.goto(env.baseUrl);
    await page.getByTestId('panel-toggle').click();
    await expect(p).toBeVisible();
    await expect(p).toHaveText('P');
    for (const [link, url] of [
      [y, 'https://yande.re/artist/show/37633'],
      [d, 'https://danbooru.donmai.us/artists/237869'],
    ]) {
      await expect(link).toHaveAttribute('href', url);
      const opened = context.waitForEvent('page');
      await link.click();
      const tab = await opened;
      await expect(tab).toHaveURL(url);
      await tab.close();
    }
  } finally {
    await page.close();
    await env.close();
  }
});
