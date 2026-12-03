// B05 M5 整改 r9a（二审 r2 §3 第 1 条）e2e：1068 的位置义务＝「普通刷新保位」，
// 且必须在**内容变化且候选跨页**时成立——旧用例让内容不变，只证明了像素没动（假绿）。
// 依据是原件不是方案：RUN-02「普通非该事件后台更新仍保位」；GM-319 的回顶只属于整轮完成，
// 由 tests/e2e/waterfall/688-completion-rescroll.spec.js 承担（含 reordered 两态）。
// 场景：18 张 → 滚到 600，记下视口顶部的作品 W → 经真实写入路径发布 40 个时间更早的同画师
// 作品（W 由此从第 1 页被挤到第 2 页）→ 名单保存成功触发本页 onBlacklistChanged → refreshView
// （真实回执链，全程不推 similarity-complete）→ 页面必须仍含 W，滚动量级不变。
// 前提两条：① 固定视口，让列数与内容高度可复现；② 等文档真的可滚动（scrollHeight ≥ 1500）
// 再滚，否则 scrollTo(0, 600) 落 0，断言就是空转。
// 夹具＝waterfall-env（进程内真实服务＋临时真库＋dist/web），不改产品代码加测试钩子。
import { openBlacklistFromSettings } from '../fixtures/blacklist.js';
import { test, expect } from '@playwright/test';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';

let env;
let seed;

test.beforeAll(async () => {
  env = await startWaterfallEnv();
  // 18 张：1280 宽 3 列 → 6 行，可滚动高度稳定高于 1500（前提②）
  seed = await seedWaterfall(env, { count: 18 });
});

test.afterAll(async () => {
  await env.close();
});

test('1068 普通后台刷新保位：内容变化跨页后仍回到当前作品（删掉锚点即红）', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 }); // 前提①：固定视口

  const refreshPosts = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().includes('/api/waterfall/refresh')) refreshPosts.push(request.url());
  });

  // 等面板读取面（GET /api/artist-panel）落地：页面进入稳定可交互态，后续断言不在首屏取数途中
  const panelRead = page.waitForResponse((response) => response.url().includes('/api/artist-panel'));
  await page.goto(env.baseUrl);
  await expect(page.getByTestId('waterfall-page')).toBeVisible();
  await expect(page.locator('[data-testid^="waterfall-item-"]').first()).toBeVisible();
  await panelRead;

  // 前提②：文档真的可滚动，600 才是有效滚动位置
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollHeight), { message: '文档高度需 ≥ 1500 才能滚到 600' })
    .toBeGreaterThanOrEqual(1500);
  // 先下滚再上滑到 600，让顶栏恢复，同时保留跨页位置断言的起点。
  await page.evaluate(() => window.scrollTo(0, 640));
  const topbar = page.getByTestId('topbar');
  await expect(topbar).toHaveClass(/sv-hidden/);
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect(topbar).not.toHaveClass(/sv-hidden/);
  expect(await page.evaluate(() => window.scrollY), '滚动位置须真的落在 600').toBe(600);

  // 当前视口顶部作品 W（从 DOM 取；与产品侧 visibleAnchorWorkId 同口径）
  const anchorWorkId = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-work-id]')];
    const crossing = cards.find((el) => {
      const { top, bottom } = el.getBoundingClientRect();
      return bottom > 0 && top <= 0;
    });
    const nearestBelow = cards
      .map((el) => ({ el, top: el.getBoundingClientRect().top }))
      .filter((entry) => entry.top > 0)
      .sort((a, b) => a.top - b.top)[0];
    const target = crossing ?? nearestBelow?.el;
    return target ? Number(target.dataset.workId) : null;
  });
  expect(anchorWorkId, '滚动到 600 后必须能取到视口顶部作品').not.toBeNull();
  const scrollBefore = await page.evaluate(() => window.scrollY);

  // 经真实写入路径发布 40 个时间更早的同画师作品（域内写者，不碰前端状态）：
  // 排序＝上传日期旧→新，故这 40 张占满第 1 页，W 被挤到第 2 页。
  const round = env.seed.round();
  for (let i = 0; i < 40; i += 1) {
    const workId = env.seed.work({
      source: 'Y',
      sourcePid: 2000 + i,
      originUrl: `https://yande.re/post/show/${2000 + i}`,
      postedAt: 1600000000000 + i * 60000,
      tags: ['touhou', 'r9a_earlier'],
      resolution: '800x600',
    });
    env.seed.release({ roundId: round.id, artistId: seed.artistId, source: 'Y', workId });
  }

  // 普通刷新的真实入口：名单保存成功 → 本页 onBlacklistChanged → refreshView（不滚动）
  const before = refreshPosts.length;
  await openBlacklistFromSettings(page);
  await expect(page.getByTestId('settings-drawer')).toBeVisible();
  await page.getByTestId('blacklist-input').fill('r9a_anchor_probe'); // 不命中任何标签：画面变化只来自上面 40 张
  await page.getByTestId('blacklist-input').press('Enter');
  await expect(page.getByTestId('blacklist-chip')).toHaveCount(1);
  await expect.poll(() => refreshPosts.length, { message: '名单保存成功必须驱动一次页面真实刷新' }).toBe(before + 1);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('settings-drawer')).toHaveCount(0);

  // 等 Vue 重渲染落定（两次 rAF），避免在渲染间隙读位置
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

  // 核心断言：W 仍在页面内，且落在可见区域（跨页后回第 1 页会让它整个消失）
  const card = page.locator(`[data-work-id="${anchorWorkId}"]`);
  await expect(card, `刷新后页面必须仍含作品 ${anchorWorkId}（候选跨页时不回第 1 页）`).toHaveCount(1);
  await expect
    .poll(
      () =>
        card.evaluate((el) => {
          const { top, bottom } = el.getBoundingClientRect();
          return bottom > 0 && top < window.innerHeight;
        }),
      { message: `作品 ${anchorWorkId} 必须仍在可见区域` },
    )
    .toBe(true);

  // 位置量级不变（不断言精确像素：重渲染允许亚像素级差异）
  expect(await page.evaluate(() => window.scrollY), '普通后台刷新必须保位（RUN-02）').toBeGreaterThanOrEqual(
    scrollBefore - 40,
  );
});
