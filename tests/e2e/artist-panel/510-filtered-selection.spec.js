import { test, expect } from '../fixtures/proof.js';
import { startWaterfallEnv } from '../fixtures/waterfall-env.js';

test('510 85 筛选后的 Ctrl+A 仅选结果，保留隐藏勾选，双计数不写回', async ({ page }) => {
  const env = await startWaterfallEnv();
  try {
    const repo = env.identityRepo;
    const ids = ['甲组一', '甲组二', '乙组一', '乙组二'].map((name, index) => {
      const id = env.seed.artist({ selected: index === 2 });
      repo.setCurrentName(id, name, 'manual');
      return id;
    });
    const writes = [];
    page.on('request', req => {
      const path = new URL(req.url()).pathname;
      if (path.endsWith('/selection')) writes.push(path);
    });
    await page.goto(env.baseUrl);
    await page.getByTestId('panel-toggle').click();
    const search = page.getByTestId('panel-search');
    const counts = page.getByTestId('selected-counts');
    await search.fill('甲组');
    await search.press('Enter');
    await expect(counts).toHaveText('已选总数 1 · 当前筛选内已选 0');
    await expect(page.getByTestId('artist-select-a' + ids[2])).toHaveCount(0);
    expect(writes).toEqual([]);
    await page.getByTestId('artist-select-a' + ids[0]).focus();
    await page.keyboard.press('Control+a');
    await expect(counts).toHaveText('已选总数 3 · 当前筛选内已选 2');
    await search.fill('');
    await search.press('Enter');
    await expect(counts).toHaveText('已选 3');
    expect(repo.listSelection()).toEqual(ids.slice(0, 3));
    expect(writes.sort()).toEqual(ids.slice(0, 2).map(id => '/api/artists/' + id + '/selection').sort());
  } finally {
    await env.close();
  }
});
