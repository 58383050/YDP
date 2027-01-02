import { test, expect, shot } from '../fixtures/proof.js';
import { openBlacklistFromSettings } from '../fixtures/blacklist.js';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';
import { expectStrictSwitchRebuild } from './653-strict-switch.js';
import { expectNameFilterPreservesSelection } from './669-name-filter.js';
import { expectSelectionRebuild } from './672-selection-rebuild.js';

async function scrollDown(page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight))
    .toBeGreaterThan(600);
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(600);
}

test('654 / R-22 单点画师名独占勾选，回顶后可用复选框追加其他画师', async ({ page }, testInfo) => {
  const env = await startWaterfallEnv();
  try {
    const { artistId: initial, workIds } = await seedWaterfall(env, { count: 45 });
    const round = env.seed.round();
    const seedArtistWork = (name, sourcePid) => {
      const artistId = env.seed.artist({ selected: false });
      env.identityRepo.setCurrentName(artistId, name, 'manual');
      const workId = env.seed.work({ sourcePid, postedAt: 1600000000000 });
      env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
      return { artistId, workId };
    };
    const target = seedArtistWork('Browse artist', 98765);
    const additional = seedArtistWork('Additional artist', 98766);
    const targetBox = page.getByTestId(`artist-select-a${target.artistId}`);
    const additionalBox = page.getByTestId(`artist-select-a${additional.artistId}`);
    const targetWork = page.getByTestId(`waterfall-item-${target.workId}`);
    const refreshes = [];
    page.on('response', (response) => {
      if (response.ok() && new URL(response.url()).pathname === '/api/waterfall/refresh') {
        refreshes.push(response.request().postDataJSON());
      }
    });
    await page.goto(env.baseUrl);
    await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-count', '40');
    await page.getByTestId('panel-toggle').click();
    await expect(targetBox).not.toBeChecked();
    await scrollDown(page);
    await shot(testInfo, page, 'before-name-click', { fullPage: false });

    await page.getByTestId(`artist-name-a${target.artistId}`).click();
    await expect(targetBox).toBeChecked();
    await expect(page.getByTestId(`artist-select-a${initial}`)).not.toBeChecked();
    expect(env.identityRepo.listSelection()).toEqual([target.artistId]);
    await expect(targetWork).toBeVisible();
    await expect(page.getByTestId(`waterfall-item-${workIds[0]}`)).toHaveCount(0);
    await expect.poll(() => refreshes).toEqual([expect.objectContaining({ artistId: target.artistId })]);
    expect(refreshes[0]).not.toHaveProperty('anchorWorkId');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await shot(testInfo, page, 'after-name-click', { fullPage: false });

    await additionalBox.check();
    await expect.poll(() => env.identityRepo.listSelection()).toEqual([target.artistId, additional.artistId]);
    await expect(targetBox).toBeChecked();
    await shot(testInfo, page, 'after-additional-selection', { fullPage: false });
  } finally {
    await env.close();
  }
});

test('654/672 手动勾选重建瀑布流并回顶，669 名称搜索只筛选侧栏', async ({ page }, testInfo) => {
  const env = await startWaterfallEnv();
  try {
    const { artistId } = await seedWaterfall(env, { count: 45 });
    const added = env.seed.artist({ selected: false });
    env.identityRepo.setCurrentName(artistId, 'Selected artist', 'manual');
    env.identityRepo.setCurrentName(added, 'Additional artist', 'manual');
    const round = env.seed.round();
    const workId = env.seed.work({ sourcePid: 98765, postedAt: 1600000000000 });
    env.seed.release({ roundId: round.id, artistId: added, source: 'Y', workId });
    const requests = [];
    page.on('request', (request) => {
      if (new URL(request.url()).pathname === '/api/waterfall/refresh') requests.push(request.postDataJSON());
    });
    await page.goto(env.baseUrl);
    await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-count', '40');
    await page.getByTestId('panel-toggle').click();
    const checkbox = page.getByTestId(`artist-select-a${added}`);
    await expect(checkbox).not.toBeChecked();
    expect(requests).toEqual([]);
    await expectNameFilterPreservesSelection(page, env.identityRepo, {
      visible: added, hidden: artistId, name: 'Additional artist',
    });
    expect(requests).toEqual([]);
    await scrollDown(page);
    await shot(testInfo, page, 'before-selection');
    await expectSelectionRebuild(page, checkbox, workId, requests);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    expect(env.identityRepo.listSelection()).toEqual([artistId, added]);
  } finally {
    await env.close();
  }
});

test('653 / R-21 右下角只有一个筛选胶囊，双向切换各重建一次并回顶', async ({ page }, testInfo) => {
  const env = await startWaterfallEnv();
  try {
    const { workIds: [onDisk, deleted] } = await seedWaterfall(env, { count: 45, linkLocalVersions: true });
    await page.goto(env.baseUrl);
    await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-count', '40');
    await expect(page.getByTestId(`waterfall-item-${onDisk}`)).toHaveCount(0);
    await expect(page.getByTestId(`waterfall-item-${deleted}`)).toHaveCount(0);
    const filter = page.getByTestId('view-filter-control');
    await expect(filter.getByRole('button')).toHaveCount(1);
    await expect(page.getByRole('button', { name: '黑名单', exact: true })).toHaveCount(0);
    await expectStrictSwitchRebuild(page, scrollDown, testInfo, { onDisk, deleted });
  } finally {
    await env.close();
  }
});

async function expectRebuildRace(page, testInfo, topFirst) {
  const env = await startWaterfallEnv();
  const top = Promise.withResolvers();
  const oldViewport = Promise.withResolvers();
  try {
    await seedWaterfall(env, { count: 90 });
    const added = env.seed.artist({ selected: false });
    const round = env.seed.round();
    const workId = env.seed.work({ sourcePid: 98765, postedAt: 1600000000000 });
    env.seed.release({ roundId: round.id, artistId: added, source: 'Y', workId });
    const responses = [];
    await page.route('**/api/waterfall/refresh', async (route) => {
      const input = route.request().postDataJSON();
      const response = await route.fetch();
      const {page: resultPage, version} = await response.json();
      const anchored = Object.hasOwn(input, 'anchorWorkId');
      responses.push({ anchored, anchor: input.anchorWorkId, page: resultPage, version });
      if (responses.length <= 2) await (anchored ? oldViewport.promise : top.promise);
      await route.fulfill({ response });
    });
    await page.goto(env.baseUrl);
    const current = page.getByTestId('waterfall-page');
    const pageInput = page.getByTestId('page-input');
    await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-count', '40');
    await pageInput.fill('2');
    await pageInput.press('Enter');
    await expect(current).toHaveAttribute('data-wf-page', '2');
    await page.getByTestId('panel-toggle').click();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeGreaterThan(600);
    await page.evaluate(() => scrollTo(0, 600));
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(600);
    await page.getByTestId('artist-select-a' + added).click({ modifiers: ['Control'] });
    await expect.poll(() => responses.length).toBe(1);
    expect(responses[0]).toMatchObject({ anchored: false, page: 1 });

    // 上滑唤回设置入口，同时保持第 2 页的视口锚点。
    await page.evaluate(() => window.scrollBy(0, -20));
    await openBlacklistFromSettings(page);
    await page.getByTestId('blacklist-input').fill('audit_does_not_match');
    await page.getByTestId('blacklist-input').press('Enter');
    await expect.poll(() => responses.length).toBe(2);
    expect(responses[1]).toMatchObject({ anchored: true, page: 2 });
    expect(responses[1].version).toBeGreaterThan(responses[0].version);
    await page.keyboard.press('Escape');
    const first = page.waitForResponse((response) => response.url().endsWith('/api/waterfall/refresh'));
    (topFirst ? top : oldViewport).resolve();
    await (await first).finished();
    if (topFirst) {
      await expect(current).toHaveAttribute('data-wf-page', '1');
      await expect(page.getByTestId(`waterfall-item-${workId}`)).toBeVisible();
    } else {
      await expect(current).toHaveAttribute('data-wf-page', '2');
      expect(await current.getAttribute('data-wf-version')).not.toBe(String(responses[1].version));
    }
    await shot(testInfo, page, 'before-second-response');
    (topFirst ? oldViewport : top).resolve();
    await expect.poll(async () => Number(await current.getAttribute('data-wf-version')))
      .toBeGreaterThanOrEqual(responses[1].version);
    await expect(current).toHaveAttribute('data-wf-page', '1');
    await expect(page.getByTestId(`waterfall-item-${workId}`)).toBeVisible();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await shot(testInfo, page, 'after-both-responses');
    await pageInput.fill('2');
    await pageInput.press('Enter');
    await expect(current).toHaveAttribute('data-wf-page', '2');
  } finally {
    top.resolve();
    oldViewport.resolve();
    await env.close();
  }
}

for (const topFirst of [false, true]) {
  test(`654/672 ${topFirst ? '无锚响应先到' : '旧视口响应先到'}，勾选重建保持第 1 页`, async ({ page }, testInfo) => {
    await expectRebuildRace(page, testInfo, topFirst);
  });
}

test('654/672 逆序回顶后对账成功仍可跳页', async ({ page }, testInfo) => {
  await expectReverseRebuild(page, testInfo, 'jump', 200);
});

test('654/672 对账在途已排队的跳页在断线后自动收尾并保留冻结页', async ({ page }, testInfo) => {
  await expectReverseRebuild(page, testInfo, 'queued-jump', 409);
});

for (const action of ['jump', 'more']) {
  for (const status of [409, 503]) {
    test(`654/672 对账断线后${action === 'jump' ? '跳页' : '加载更多'}遇到 ${status} 保持冻结页`, async ({ page }, testInfo) => {
      await expectReverseRebuild(page, testInfo, action, status);
    });
  }
}

async function expectReverseRebuild(page, testInfo, action, status) {
  const env = await startWaterfallEnv();
  const first = Promise.withResolvers();
  const disconnect = Promise.withResolvers();
  const queued = action === 'queued-jump';
  try {
    const { artistId, workIds } = await seedWaterfall(env, { count: 90 });
    const additions = Array.from({ length: 2 }, () => env.seed.artist({ selected: false }));
    const responses = [];
    let issued = 0;
    await page.route('**/api/waterfall/refresh', async (route) => {
      const order = ++issued;
      if (order === 1) await first.promise;
      if (order === 3 && status !== 200) {
        if (queued) await disconnect.promise;
        return route.abort('connectionreset');
      }
      const response = await route.fetch();
      const { version, page: resultPage } = await response.json();
      responses.push({ order, version, page: resultPage });
      await route.fulfill({ response });
    });
    await page.goto(env.baseUrl);
    const current = page.getByTestId('waterfall-page');
    const pageInput = page.getByTestId('page-input');
    const pagePending = page.getByTestId('page-pending');
    await expect(page.getByTestId('waterfall-page')).toHaveAttribute('data-wf-count', '40');
    await pageInput.fill('2');
    await pageInput.press('Enter');
    await expect(current).toHaveAttribute('data-wf-page', '2');
    await page.getByTestId('panel-toggle').click();
    for (const [i, id] of additions.entries()) {
      await page.getByTestId(`artist-select-a${id}`).click({ modifiers: ['Control'] });
      await expect.poll(() => issued).toBe(i + 1);
    }
    await expect(current).toHaveAttribute('data-wf-version', '2');
    await expect(current).toHaveAttribute('data-wf-page', '1');
    await shot(testInfo, page, 'second-request-committed');
    const pageRequests = [];
    page.on('request', (request) => {
      if (new URL(request.url()).pathname === '/api/waterfall/page') pageRequests.push(request.url());
    });
    if (status === 200) {
      await pageInput.fill('2');
      await pageInput.press('Enter');
    }
    first.resolve();
    await expect.poll(() => responses.slice(0, 2)).toEqual([
      { order: 2, version: 2, page: 1 }, { order: 1, version: 3, page: 1 },
    ]);
    const cards = page.locator('[data-work-id]');
    const cardIds = () => cards.evaluateAll((nodes) => nodes.map((node) => Number(node.dataset.workId)));
    const firstPageSet = new Set(workIds.slice(0, 40));
    const expectFirstPageHeld = async () => {
      await expect(current).toHaveAttribute('data-wf-count', '40');
      const visible = await cardIds();
      expect(visible.length).toBeGreaterThan(0);
      expect(visible.every((id) => firstPageSet.has(id))).toBe(true);
    };
    if (status === 200) {
      await expect.poll(async () => Number(await current.getAttribute('data-wf-version'))).toBeGreaterThanOrEqual(3);
    } else if (!queued) {
      await expect(page.getByTestId('waterfall-refresh-error')).toBeVisible();
      await expect(current).toHaveAttribute('data-wf-version', '2');
      await expect(current).toHaveAttribute('data-wf-pending', '0');
      await expectFirstPageHeld();
      await shot(testInfo, page, 'reconciliation-failed');
      const round = env.seed.round();
      // 历史补录排在原首屏之前。若翻页暗中刷新，旧锚会被移至第 2 页。
      for (let i = 0; i < 40; i += 1) {
        const workId = env.seed.work({ sourcePid: 9000 + i, postedAt: 1600000000000 + i });
        env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
      }
      if (status === 503) {
        await page.route('**/api/waterfall/page?*', (route) => route.fulfill({ status }));
      }
    }
    expect(pageRequests).toEqual([]);
    await expect(current).toHaveAttribute('data-wf-page', '1');
    expect(env.identityRepo.listSelection()).toEqual([artistId, ...additions]);
    await shot(testInfo, page, 'before-page-action');
    if (queued) {
      await expect.poll(() => issued).toBe(3);
      await pageInput.fill('2');
      await pageInput.press('Enter');
      await expect(pagePending).toHaveText('正在准备第 2 页');
      await expect(current).toHaveAttribute('data-wf-pending', '0');
      expect(pageRequests).toEqual([]);
      await expectFirstPageHeld();
      await shot(testInfo, page, 'queued-during-reconciliation');
    }
    const paged = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/waterfall/page', { timeout: 5000 });
    if (queued) {
      disconnect.resolve();
    } else if (action === 'more') {
      await page.getByTestId('waterfall-load-more').click();
    } else {
      await pageInput.fill(status === 503 ? '3' : '2');
      await pageInput.press('Enter');
    }
    const response = await paged;
    expect(response.status()).toBe(status);
    await expect(current).toHaveAttribute('data-wf-pending', '0');
    if (status !== 200) {
      expect(new URL(response.url()).searchParams.get('version')).toBe('2');
      expect(issued).toBe(3);
      if (status === 409) expect(await response.json()).toEqual({ error: 'stale_view' });
      if (queued) {
        expect(pageRequests).toEqual([response.url()]);
        expect(new URL(response.url()).searchParams.get('page')).toBe('2');
      }
      await expect(page.getByTestId('waterfall-refresh-error')).toContainText(
        status === 409 ? '冻结视图已失效' : 'HTTP 503',
      );
      await expect(current).toHaveAttribute('data-wf-version', '2');
      await expect(current).toHaveAttribute('data-wf-page', '1');
      await expect(pageInput).toHaveValue('1');
      await expect(pagePending).toHaveCount(0);
      await expectFirstPageHeld();
      await shot(testInfo, page, 'frozen-page-retained');
      return;
    }
    await expect(current).toHaveAttribute('data-wf-page', '2');
    await expect(current).toHaveAttribute('data-wf-count', String(action === 'more' ? 80 : 40));
    await expect(page.getByTestId('waterfall-refresh-error')).toHaveCount(0);
    await shot(testInfo, page, 'page-two');
  } finally {
    first.resolve();
    disconnect.resolve();
    await env.close();
  }
}
