import { test, expect, shot } from '../fixtures/proof.js';
import { seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';

test('654/669/672 R-13 顶栏随画师勾选变更，搜索侧栏不改选中画师', async ({ page }, testInfo) => {
  const env = await startWaterfallEnv();
  try {
    const { artistId } = await seedWaterfall(env, { count: 40 });
    const second = env.seed.artist({ selected: false });
    env.identityRepo.setCurrentName(artistId, 'Selected artist', 'manual');
    env.identityRepo.setCurrentName(second, 'Additional artist', 'manual');
    await page.route('**/api/platform/connection', (route) => route.fulfill({ json: { status: 'ok' } }));
    await page.goto(env.baseUrl);
    const bar = page.getByTestId('topbar');
    const search = bar.getByRole('searchbox', { name: '当前勾选画师' });
    await expect(search).toHaveValue('Selected artist');
    await expect(search).toHaveCSS('border-radius', '24px');
    await expect(bar).toHaveCSS('background-color', 'rgba(246, 248, 252, 0.82)');
    await expect(bar.getByTestId('topbar-info')).toContainText('40 Posts - Page');
    await expect(bar.getByTestId('topbar-info').getByRole('button')).toHaveCount(0);
    await expect(bar.getByTestId('topbar-actions').getByRole('button').first()).toHaveAccessibleName('杂图反查');
    await shot(testInfo, page, 'topbar', { fullPage: false });

    await page.getByTestId('panel-toggle').click();
    await page.getByTestId('panel-search').fill('Additional');
    await page.getByTestId('panel-search').press('Enter');
    await expect(page.getByTestId(`artist-row-a${artistId}`)).toHaveCount(0);
    await expect(search).toHaveValue('Selected artist');
    await page.getByTestId(`artist-select-a${second}`).check();
    await expect(search).toHaveValue('');
  } finally {
    await env.close();
  }
});

