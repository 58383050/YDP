import sharp from 'sharp';
import { createServer } from 'node:http';
import { listenFree } from '../../integration/_listen.js';
import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createVisitAdmission } from '../../../src/server/platform/works/metadata.js';
import { test, expect, shot } from '../fixtures/proof.js';
import { PNG_2PX, seedWaterfall, startWaterfallEnv } from '../fixtures/waterfall-env.js';

test('R-13 横向排版和封面悬停档位，设置抽屉沿用胶囊控件', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  const env = await startWaterfallEnv();
  try {
    const { artistId } = await seedWaterfall(env, { count: 12 });
    env.identityRepo.setCurrentName(artistId, 'Selected artist', 'manual');
    for (const [key, value] of Object.entries({
      waterfall_masonry_layout: 'justified',
      waterfall_show_reso: true,
      waterfall_full_img_preload: true,
    })) {
      expect((await page.request.put(`${env.baseUrl}/api/ui-prefs/${key}`, { data: { value } })).ok()).toBe(true);
    }
    await page.route('**/api/platform/connection', (route) => route.fulfill({ json: { status: 'ok' } }));
    await page.goto(env.baseUrl);
    const grid = page.getByTestId('waterfall-masonry');
    await expect(grid).toHaveClass(/justified-container/);
    const cards = grid.locator('[data-work-id]');
    await expect(cards).toHaveCount(12);
    const items = await cards.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()));
    const firstRow = items.filter((item) => item.top === items[0].top);
    expect(firstRow.length).toBeGreaterThan(1);
    for (const item of firstRow) expect(item.height).toBeCloseTo(firstRow[0].height, 1);
    expect(Math.abs(firstRow.at(-1).right - (await grid.boundingBox()).width - firstRow[0].left)).toBeLessThan(1);
    expect(firstRow[1].left - firstRow[0].right).toBeCloseTo(8, 1);
    const card = cards.first();
    await expect(card.getByTestId('card-resolution')).toBeVisible();
    await expect(card.getByTestId('card-cover')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await shot(testInfo, page, 'justified', { fullPage: false });

    await card.hover();
    const actions = card.getByTestId('card-actions');
    await expect(actions.getByRole('button')).toHaveCount(3);
    await expect(actions.getByRole('button', { name: '新建标签打开' })).toBeVisible();
    const rotateColor = await actions.getByTestId('card-rotate').evaluate((el) => getComputedStyle(el).color);
    expect(['rgb(0, 29, 53)', 'rgb(255, 255, 255)']).toContain(rotateColor);
    await expect(actions).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.4)');
    await expect(actions).toHaveCSS('backdrop-filter', 'blur(10px)');
    await actions.getByTestId('card-rotate').click();
    await actions.getByRole('button', { name: '下载' }).hover();
    const menu = actions.getByTestId('card-download-menu');
    await expect(menu.getByRole('button')).toHaveText(['5', '4', '3', '2']);
    const tier = menu.getByRole('button', { name: '3', exact: true });
    await expect(menu).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.4)');
    await expect(menu).toHaveCSS('backdrop-filter', 'blur(10px)');
    for (const button of [actions.getByTestId('card-download'), ...await menu.getByRole('button').all()]) {
      await expect(button).toHaveCSS('width', '36px');
      await expect(button).toHaveCSS('height', '36px');
    }
    await expect(tier).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await tier.hover();
    await expect(tier).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.4)');
    await expect(tier).toHaveCSS('border-radius', '24px');
    await expect(actions).toHaveCSS('opacity', '1');
    await shot(testInfo, page, 'hover', { fullPage: false });

    await page.route('**/api/download/request', (route) => route.fulfill({ json: { created: true } }));
    const request = page.waitForRequest((entry) => entry.url().endsWith('/api/download/request'));
    await tier.click();
    expect((await request).postDataJSON()).toEqual({
      workId: Number(await card.getAttribute('data-work-id')), pageKey: null, tier: 3, angle: 90,
    });
    const settings = page.getByTestId('settings-drawer');
    await page.getByTestId('topbar-settings').click();
    await expect(settings).toHaveCSS('background-color', 'rgb(233, 238, 246)');
    await expect(settings.getByTestId('waterfall_preload_num')).toHaveCSS('border-radius', '24px');
    const select = settings.getByTestId('waterfall_masonry_layout').locator('.v-select');
    await expect(select).toHaveCSS('border-radius', '24px');
    await expect(select).toHaveCSS('background-color', 'rgb(246, 248, 252)');
    const input = settings.getByTestId('hd-cache-max-mib');
    await input.click({ position: { x: (await input.boundingBox()).width - 10, y: 10 } });
    await expect(input).toBeFocused();
    await shot(testInfo, page, 'settings', { fullPage: false });
  } finally {
    await env.close();
  }
});

test('24 R-13 detail shows source, time, artist and vertical tags around the image', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  const env = await startWaterfallEnv();
  try {
    const { artistId, workIds } = await seedWaterfall(env, { count: 3, linkLocalVersions: true, localOwned: 0 });
    const origin = createServer((req, res) => {
      const query = new URL(req.url, 'http://localhost').searchParams;
      const posts = [{
        id: 100, tags: 'touhou hakurei_reimu artist_a circle_tag fault_tag scenery', width: 800, height: 600,
      }];
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify(query.get('api_version') === '2' && query.get('include_tags') === '1'
        ? { posts, tags: {
          touhou: 'copyright', hakurei_reimu: 'character', artist_a: 'artist',
          circle_tag: 'circle', fault_tag: 'faults', scenery: 'general',
        } }
        : posts));
    });
    const port = await listenFree(origin);
    try {
      const client = createMoebooruClient({ origin: 'http://127.0.0.1:' + port });
      const fetcher = createRecordFetcher({ clients: () => client });
      const [record] = await fetcher.fetchAccountRecords('Y', 'artist_a');
      const admission = createVisitAdmission(env.db).admitSourceRecord(record, { artistId });
      expect(admission.workId).toBe(workIds[0]);
    } finally {
      await new Promise((resolve) => origin.close(resolve));
    }
    env.identityRepo.setCurrentName(artistId, 'Selected artist', 'manual');
    const previewBytes = await sharp({
      create: { width: 880, height: 620, channels: 3, background: '#a9bac9' },
    }).png().toBuffer();
    env.seed.writeLib('artistA/100 artistA.png', previewBytes);
    await page.route('**/api/platform/connection', (route) => route.fulfill({ json: { status: 'ok' } }));
    await page.goto(env.baseUrl);
    await page.locator(`[data-work-id="${workIds[0]}"]`).getByTestId('card-cover').click();
    const dialog = page.getByTestId('preview-dialog');
    await expect(dialog.getByTestId('preview-image')).toBeVisible();
    await expect(dialog.getByTestId('preview-post-id')).toHaveCSS('background-color', 'rgb(194, 231, 255)');
    await expect(dialog.getByTestId('preview-time')).toBeVisible();
    await expect(dialog.getByTestId('preview-download').locator('svg path')).toHaveCount(1);
    await expect(dialog.getByText('Selected artist', { exact: true })).toHaveCount(0);
    const zoom = dialog.getByRole('button', { name: '查看大图' });
    await expect(zoom).toHaveCSS('width', '40px');
    await expect(zoom.locator('svg')).toHaveCSS('width', '24px');
    await zoom.click({ trial: true });
    const before = await zoom.boundingBox();
    await expect(zoom).toHaveCSS('color', 'rgb(26, 115, 232)');
    await zoom.click();
    await expect(dialog.getByRole('button', { name: '缩小' })).toBeVisible();
    expect(await dialog.getByTestId('preview-zoom-out').boundingBox()).toEqual(before);
    await dialog.getByTestId('preview-zoom-out').click();
    const tags = dialog.getByTestId('preview-tags');
    await expect(tags).toHaveCSS('flex-direction', 'column');
    await expect(tags.locator('.tag_type_general, .tag_type_faults')).toHaveCount(0);
    for (const [tag, type, color] of [
      ['touhou', 'copyright', 'rgb(249, 213, 255)'],
      ['hakurei_reimu', 'character', 'rgb(196, 255, 199)'],
      ['artist_a', 'artist', 'rgb(255, 220, 176)'],
      // 2026-12-19 用户裁决：原件社团标签圈色 #26C6DA、白字（旧断言浅蓝 c2e7ff 已按新裁决更正）。
      ['circle_tag', 'circle', 'rgb(38, 198, 218)'],
    ]) {
      const chip = tags.getByTestId('preview-tag-' + tag);
      await expect(chip).toHaveClass(new RegExp('tag_type_' + type));
      await expect(chip).toHaveCSS('background-color', color);
      if (type === 'circle') await expect(chip).toHaveCSS('color', 'rgb(255, 255, 255)');
    }
    for (const id of ['preview-prev', 'preview-next', 'preview-close', 'preview-rotate', 'preview-download']) {
      await expect(dialog.getByTestId(id)).toHaveCSS('border-radius', '50%');
      await expect(dialog.getByTestId(id)).toHaveCSS('background-color', 'rgb(194, 231, 255)');
    }
    await expect(dialog.getByRole('button', { name: /^(显示|导出)$/ })).toHaveCount(0);
    await page.mouse.move(500, 500);
    await shot(testInfo, page, 'preview', { fullPage: false });
  } finally {
    await env.close();
  }
});

test('41/668 R-13 Danbooru detail colors original tags and keeps the existing source label', async ({ page }, testInfo) => {
  const env = await startWaterfallEnv();
  try {
    const artistId = env.seed.artist();
    const round = env.seed.round();
    const post = {
      id: 501,
      tag_string: 'artist_a touhou hakurei_reimu scenery highres',
      tag_string_artist: 'artist_a',
      tag_string_copyright: 'touhou',
      tag_string_character: 'hakurei_reimu',
      tag_string_general: 'scenery',
      tag_string_meta: 'highres',
      image_width: 800,
      image_height: 600,
    };
    const origin = createServer((req, res) => {
      if (!req.url.startsWith('/posts.json?')) {
        res.writeHead(404).end();
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([post]));
    });
    const port = await listenFree(origin);
    let admission;
    try {
      const client = createDanbooruClient({ origin: 'http://127.0.0.1:' + port });
      const fetcher = createRecordFetcher({ clients: () => client });
      const [record] = await fetcher.fetchAccountRecords('D', 'artist_a');
      admission = createVisitAdmission(env.db).admitSourceRecord(record, { artistId, now: 1700000000000 });
    } finally {
      await new Promise((resolve) => origin.close(resolve));
    }
    env.seed.release({ roundId: round.id, artistId, source: 'D', workId: admission.workId });
    env.seed.localFile({
      artistId, relPath: 'artistA/501.png', bytes: PNG_2PX, versionId: env.seed.versionIdOf(admission.workId),
    });
    await page.route('**/api/platform/connection', (route) => route.fulfill({ json: { status: 'ok' } }));
    await page.goto(env.baseUrl);
    const card = page.getByTestId('waterfall-item-' + admission.workId);
    await expect(card.getByTestId('card-source')).toHaveText('D');
    await expect(card.getByTestId('preview-tags')).toHaveCount(0);
    await card.getByTestId('card-cover').click();
    const tags = page.getByTestId('preview-dialog').getByTestId('preview-tags');
    await expect(tags.locator('.tag_type_general, .tag_type_faults')).toHaveCount(0);
    for (const [tag, type, color] of [
      ['artist_a', 'artist', 'rgb(255, 220, 176)'],
      ['touhou', 'copyright', 'rgb(249, 213, 255)'],
      ['hakurei_reimu', 'character', 'rgb(196, 255, 199)'],
    ]) {
      const chip = tags.getByTestId('preview-tag-' + tag);
      await expect(chip).toContainText(tag);
      await expect(chip).toHaveClass(new RegExp('tag_type_' + type));
      await expect(chip).toHaveCSS('background-color', color);
    }
    await shot(testInfo, page, 'danbooru-tags', { fullPage: false });
  } finally {
    await env.close();
  }
});

test('24 R-13 opens Y 4100 in a new tab without a content backlink', async ({ page, context }, testInfo) => {
  const env = await startWaterfallEnv();
  try {
    const artistId = env.seed.artist();
    const round = env.seed.round();
    const workId = env.seed.work({ sourcePid: 4100 });
    env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
    const url = 'https://yande.re/post/show/4100';
    await context.route(url, (route) => route.fulfill({ body: 'Y 4100' }));
    await page.goto(env.baseUrl);
    const card = page.getByTestId('waterfall-item-' + workId);
    await card.hover();
    const button = card.getByTestId('card-open-external');
    await expect(button).toBeVisible();
    await shot(testInfo, page, 'hover', { fullPage: false });
    const newTab = context.waitForEvent('page');
    await button.click();
    const opened = await newTab;
    await opened.waitForURL(url);
    expect(await opened.evaluate(() => window.opener)).toBeNull();
    await opened.close();
  } finally {
    await env.close();
  }
});
