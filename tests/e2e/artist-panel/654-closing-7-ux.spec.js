import fs from 'node:fs';
import path from 'node:path';
import { test, expect, shot } from '../fixtures/proof.js';
import sharp from 'sharp';
import { PNG_2PX, startWaterfallEnv } from '../fixtures/waterfall-env.js';
import { fakePlatform835, pointAdaptersAt } from '../../unit/b12/_835-platform.js';

for (const { name, id, edge, inside } of [
  { name: '左缘画师', id: 'artist-panel', edge: 0, inside: 150 },
  { name: '右缘通知', id: 'notification-panel', edge: 1199, inside: 1050 },
]) {
  for (const [exit, x, y] of [['回到内容区', 600, 130], ['上移离开触发区', edge, 63]]) {
    test(`654 ${name}触发后直接${exit}，400ms 后收起`, async ({ page }, testInfo) => {
      const env = await startWaterfallEnv();
      try {
        await page.setViewportSize({ width: 1200, height: 800 });
        await page.goto(env.baseUrl);
        const drawer = page.getByTestId(id);
        await page.mouse.move(edge, 63);
        await page.mouse.move(edge, 65);
        await drawer.waitFor({ state: 'visible', timeout: 3000 });
        const leftAt = performance.now();
        await page.mouse.move(x, y);
        await drawer.waitFor({ state: 'hidden', timeout: 1500 });
        expect(performance.now() - leftAt).toBeGreaterThanOrEqual(400);
        await shot(testInfo, page, 'edge-closed');
      } finally {
        await env.close();
      }
    });
  }

  test(`654 ${name}悬停展开，进入栏内保持，移出后收起`, async ({ page }, testInfo) => {
    const env = await startWaterfallEnv();
    try {
      await page.setViewportSize({ width: 1200, height: 800 });
      await page.goto(env.baseUrl);
      const drawer = page.getByTestId(id);
      await expect(drawer).toHaveCount(0);
      await page.mouse.move(600, 180);
      await page.mouse.move(edge, 180);
      await expect(drawer).toBeVisible();
      await page.mouse.move(inside, 240);
      await page.mouse.move(600, 240);
      await page.mouse.move(inside, 240);
      await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 450)));
      await expect(drawer).toBeVisible();
      await shot(testInfo, page, id);
      await page.mouse.move(600, 240);
      await expect(drawer).toHaveCount(0);
    } finally {
      await env.close();
    }
  });
}

test('654 空库及已有库可导入配置目录，并从本地作品号反查画师', async ({ page }, testInfo) => {
  const cleanup = [];
  const platform = await fakePlatform835({ after: (close) => cleanup.push(close) }, {
    data: {
      illust: { 5550: { userId: '9001', userName: '画师甲' } },
      dPosts: { 8880: { tag_string_artist: '画师甲' } },
    },
  });
  const env = await startWaterfallEnv({ identifyBaseUrl: platform.origin });
  try {
    pointAdaptersAt(env.db, platform.origin);
    fs.mkdirSync(env.libRoot, { recursive: true });
    const scans = [];
    const remote = [];
    page.on('request', (request) => {
      if (request.url().endsWith('/api/library/rescan')) scans.push(request.method());
      if (request.url().endsWith('/api/identify')) remote.push(request.postDataJSON());
    });
    await page.goto(env.baseUrl);
    await page.getByTestId('panel-toggle').click();
    await expect(page.getByTestId('empty-state')).toHaveAttribute('data-kind', 'empty-library');
    const openImport = page.getByRole('button', { name: '导入本地目录', exact: true });
    const lookup = page.getByRole('button', { name: '本地反查', exact: true });
    const search = page.getByTestId('panel-search');
    await expect(openImport).toBeVisible();
    await expect(lookup).toHaveCount(0);
    for (const [index, name] of ['artist-2', '本地画师乙'].entries()) {
      const folder = path.join(env.libRoot, name);
      fs.mkdirSync(folder);
      if (index === 0) {
        const jpeg = await sharp(PNG_2PX).jpeg().toBuffer();
        for (const fileName of [
          '555 p0 artist-2.jpg', '555 p0 artist-2-1.jpg', 'D_888 artist-2.jpg',
          'D_1234 artist-2.jpg', 'D_890 artist-2-2.jpg', 'yande.re 1234.jpg',
        ]) {
          fs.writeFileSync(path.join(folder, fileName), jpeg);
        }
      }
      await openImport.click();
      await expect(page.getByTestId('local-library-root')).toHaveText(env.libRoot);
      expect(scans).toHaveLength(index);
      await shot(testInfo, page, `导入-${name}`);
      const scanned = page.waitForResponse((response) =>
        response.url().endsWith('/api/library/rescan') && response.request().method() === 'POST');
      await page.getByRole('button', { name: '扫描并导入' }).click();
      expect(await (await scanned).json()).toMatchObject({ scan: { added: [name], unattributed: [] } });
      await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
      await page.getByRole('button', { name: '关闭目录导入' }).click();
    }
    expect(scans).toEqual(['POST', 'POST']);
    const otherArtist = env.identityRepo.listArtists().find(({ id }) =>
      env.identityRepo.currentName(id) === '本地画师乙');
    env.identityRepo.addAccount({ artistId: otherArtist.id, platform: 'P', accountUid: '555' });
    await page.reload();
    if (!(await search.isVisible())) await page.getByTestId('panel-toggle').click();
    const owner = page.getByRole('button', { name: 'artist-2', exact: true });
    const other = page.getByRole('button', { name: '本地画师乙', exact: true });
    const submit = page.getByTestId('panel-search-submit');
    for (const term of ['pid555', 'yid1234', 'did888', 'did890']) {
      await search.fill(term);
      await expect(other).toHaveCount(0);
      await expect(owner).toBeVisible();
      await search.press('Enter');
      await expect(owner).toBeVisible();
      await expect(submit).toBeEnabled();
      expect(remote).toHaveLength(0);
    }
    await shot(testInfo, page, '本地作品号命中画师');
    await search.fill('uid555');
    await expect(owner).toHaveCount(0);
    await expect(other).toBeVisible();
    expect(remote).toHaveLength(0);
    const crossSite = page.waitForResponse((response) =>
      new URL(response.url()).searchParams.get('q') === 'pid1234');
    await search.fill('pid1234');
    expect(await (await crossSite).json()).toMatchObject({ artists: [] });
    await search.fill('pid5550');
    const identified = page.waitForResponse((response) =>
      response.url().endsWith('/api/identify') && response.request().method() === 'POST');
    await search.press('Enter');
    expect(await (await identified).json()).toMatchObject({ outcome: 'ok', candidates: [{ accountUid: '9001' }] });
    expect(remote).toEqual([{ text: 'pid5550' }]);
    await expect(page.getByTestId('search-candidates')).toBeVisible();
    await shot(testInfo, page, '本地未命中后提交-Pixiv');
    await search.fill('did8880');
    const danbooru = page.waitForResponse((response) => response.url().endsWith('/api/identify'));
    await submit.click();
    expect(await (await danbooru).json()).toMatchObject({ outcome: 'ok', candidates: [{ accountUid: '601' }] });
    expect(remote).toEqual([{ text: 'pid5550' }, { text: 'did8880' }]);
    await expect(page.getByTestId('search-candidates')).toBeVisible();
    await shot(testInfo, page, '本地未命中后提交-Danbooru');
  } finally {
    await env.close();
    for (const close of cleanup.reverse()) await close();
  }
});
