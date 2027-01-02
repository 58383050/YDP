// B05 M5 整改 r7a（一审 r7 N-02）e2e：688 的位置义务＝「整轮完成一律回顶」。
// 依据是原件不是方案：GM-319「整轮真正完成时……明确不保持当前滚动/观看锚点」，
// RUN-02「仅相关整轮相似度真正结束后，统一全流重排且不保护观看/滚动位置」。
// reordered 只决定完成通知文案（GM-320），不参与滚动判定——故本用例两段都断言回顶：
//   ① reordered=false（完成但未重排）→ scrollY 0（旧实现按 reordered 判位置，此段会红）
//   ② reordered=true（完成且重排）→ scrollY 0
// 前提两条：固定视口（列数与内容高度可复现）＋文档真的可滚动（scrollHeight ≥ 1500），
// 否则 scrollTo(0, 600) 落 0，回顶断言就是空转。夹具＝waterfall-env，不改产品代码加钩子。
import { test, expect } from '@playwright/test';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';

let env;
let seed;

test.beforeAll(async () => {
  env = await startWaterfallEnv();
  // 45 张＝两页（PAGE_SIZE=40）：跨页反例需要真的能翻到第 2 页；首页分支照旧可滚。
  seed = await seedWaterfall(env, { count: 45 });
});

test.afterAll(async () => {
  await env.close();
});

// 完成事实的唯一真实写者是 runner（decide(clusters) → reordered 列）。本用例只消费读面
// （GET /api/waterfall/similarity/round），故两种取值按「runner 写同一列」的方式在临时真库里
// 摆好，不经产品旁路，也不新增测试专用入口。
function completeRound({ reordered }) {
  const { roundId } = env.seed.cluster({ artistId: seed.artistId, workIds: seed.workIds.slice(1, 4) });
  env.db.prepare('UPDATE similarity_round SET reordered = ? WHERE id = ?').run(reordered ? 1 : 0, roundId);
  return roundId;
}

test('688 整轮完成一律回顶：reordered 为 false 与 true 都不保位（GM-319、RUN-02）', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });

  const refreshPosts = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().includes('/api/waterfall/refresh')) refreshPosts.push(request.url());
  });

  // 会话的勾选范围取自面板读取面（GET /api/artist-panel）：等它落地，完成事实才落在范围内
  const panelRead = page.waitForResponse((response) => response.url().includes('/api/artist-panel'));
  await page.goto(env.baseUrl);
  await expect(page.getByTestId('waterfall-page')).toBeVisible();
  await expect(page.locator('[data-testid^="waterfall-item-"]').first()).toBeVisible();
  await panelRead;

  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollHeight), { message: '文档高度需 ≥ 1500 才能滚到 600' })
    .toBeGreaterThanOrEqual(1500);

  async function scrollTo600() {
    await page.evaluate(() => window.scrollTo(0, 600));
    expect(await page.evaluate(() => window.scrollY), '滚动位置须真的落在 600（回顶断言的前提）').toBe(600);
  }

  // 触发一次完成事实并等整条链跑完：evaluate 返回的是会话的推进链，其内已 await 页面应用回调，
  // 因此 resolve 时 refreshView 与随后的回顶都已执行（不用固定等待时间）。
  async function fireCompletion(roundId) {
    const before = refreshPosts.length;
    await page.evaluate(
      async ({ artistId, roundId }) => {
        const root = document.querySelector('#app').__vue__;
        await root.$similarity.handleWaterfallEvent({ kind: 'similarity-complete', artistId, roundId });
      },
      { artistId: seed.artistId, roundId },
    );
    // 反证「应用真的发生」：只有页面订阅成立、回调返回 true，会话才提交，回顶断言才有意义
    expect(refreshPosts.length, '完成事实必须驱动页面真实刷新').toBe(before + 1);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  }

  // ① 完成但未重排：旧实现按 reordered 判位置会保位，此段就是那条错的语义反证。
  await scrollTo600();
  await fireCompletion(completeRound({ reordered: false }));
  expect(
    await page.evaluate(() => document.documentElement.scrollHeight),
    '刷新后画面高度不变（回顶不是被夹到 0 的假象）',
  ).toBeGreaterThanOrEqual(1500);
  expect(await page.evaluate(() => window.scrollY), '完成但未重排同样不保位：整轮完成即回顶（GM-319）').toBe(0);

  // ② 完成且重排：同上，reordered 只影响通知文案（GM-320）。
  await scrollTo600();
  await fireCompletion(completeRound({ reordered: true }));
  expect(await page.evaluate(() => window.scrollY), '整轮重排完成必须回顶（GM-319）').toBe(0);
});

// r10-b01：完成刷新曾经无条件带视口锚（:316 的 body），从第 2 页触发完成时服务端按旧锚归页，
// 结算后 scrollTo(0,0) 回到的是第 2 页页顶而不是全流顶部。义务段：整轮完成＝全流重建、不保护
// 观看锚点（GM-319、RUN-02）——请求体不带 anchorWorkId 才是「回全流首屏」，服务端无锚即第 1 页。
test('688 完成刷新不带视口锚：第 2 页触发完成 → 请求无 anchorWorkId、响应第 1 页无锚、回顶', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });

  const refreshBodies = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().includes('/api/waterfall/refresh')) refreshBodies.push(request.postDataJSON());
  });

  const panelRead = page.waitForResponse((response) => response.url().includes('/api/artist-panel'));
  const initialWaterfall = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/waterfall');
  await page.goto(env.baseUrl);
  const firstPayload = await (await initialWaterfall).json();
  const root = page.getByTestId('waterfall-page');
  await expect(root).toBeVisible();
  await expect(page.locator('[data-testid^="waterfall-item-"]').first()).toBeVisible();
  await panelRead;

  const firstPageIds = firstPayload.items.map((item) => Number(item.workId));
  expect(firstPageIds.length, '首屏一页应为 40 张（PAGE_SIZE）').toBe(40);
  await expect(root).toHaveAttribute('data-wf-count', '40');

  const secondPageResp = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/waterfall/page');
  await page.getByTestId('waterfall-load-more').dispatchEvent('click');
  const secondPayload = await (await secondPageResp).json();
  await expect(root).toHaveAttribute('data-wf-page', '2');
  await expect(root).toHaveAttribute('data-wf-count', '45');

  const secondPageIds = secondPayload.items.map((item) => Number(item.workId)).filter((id) => !firstPageIds.includes(id));
  expect(secondPageIds.length, '第 2 页应新增 5 张').toBe(5);

  const readViewportAnchor = () =>
    page.evaluate(() => {
      let nearest = null;
      for (const el of document.querySelectorAll('[data-work-id]')) {
        const { top, bottom } = el.getBoundingClientRect();
        if (bottom <= 0) continue;
        if (top <= 0) return Number(el.dataset.workId);
        if (!nearest || top < nearest.top) nearest = { top, id: Number(el.dataset.workId) };
      }
      return nearest && nearest.id;
    });
  // 视口锚落在第 2 页作品上：滚到底部区域使视口顶边落在第 2 页作品上，
  // 旧实现会把这张作品写进刷新请求，服务端据此归第 2 页（才有归页差异）。
  const anchorOnSecondPage = async () => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(readViewportAnchor).toEqual(expect.any(Number));
    const targetY = await page.evaluate((p1Ids) => {
      let maxBottom = 0;
      for (const el of document.querySelectorAll('[data-work-id]')) {
        if (!p1Ids.includes(Number(el.dataset.workId))) continue;
        maxBottom = Math.max(maxBottom, el.getBoundingClientRect().bottom + window.scrollY);
      }
      return maxBottom > 0 ? Math.ceil(maxBottom) + 1 : window.scrollY;
    }, firstPageIds);
    await page.evaluate((y) => window.scrollTo(0, y), targetY);
    await expect.poll(async () => secondPageIds.includes(await readViewportAnchor())).toBe(true);
  };

  await anchorOnSecondPage();
  const viewportAnchor = await readViewportAnchor();
  expect(secondPageIds, '视口顶部需是第 2 页作品（旧锚才有归页差异）').toContain(viewportAnchor);
  expect(await page.evaluate(() => window.scrollY), '须真的停在第 2 页区域').toBeGreaterThan(0);

  const requestBodiesBefore = refreshBodies.length;
  const responsePromise = page.waitForResponse(
    (response) => response.request().method() === 'POST' && response.url().includes('/api/waterfall/refresh'),
  );
  const roundId = completeRound({ reordered: false });
  await page.evaluate(
    async ({ artistId, roundId }) => {
      const root = document.querySelector('#app').__vue__;
      await root.$similarity.handleWaterfallEvent({ kind: 'similarity-complete', artistId, roundId });
    },
    { artistId: seed.artistId, roundId },
  );
  const payload = await (await responsePromise).json();
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

  const fresh = refreshBodies.slice(requestBodiesBefore);
  expect(fresh.length, '完成事实必须驱动页面真实刷新').toBe(1);
  expect(fresh[0], '完成重建的请求体不得带视口锚（带键即保位语义）').not.toHaveProperty('anchorWorkId');
  expect(fresh[0].viewId, '仍只替换本页所属浏览文档').toBe(await page.getByTestId('waterfall-page').getAttribute('data-wf-view'));
  expect(payload.page, '无锚即全流第 1 页').toBe(1);
  expect(payload.anchor, '无锚请求的响应不带页锚').toBeNull();
  expect(await page.evaluate(() => document.documentElement.scrollHeight), '回顶不是被短页夹到 0').toBeGreaterThanOrEqual(1500);
  expect(await page.evaluate(() => window.scrollY), '完成即回全流顶部（GM-319）').toBe(0);

  // reordered=true 同语义：通知文案变，刷新请求体与落点不变（GM-320 不参与滚动判定）。
  await page.getByTestId('waterfall-load-more').dispatchEvent('click');
  await expect(root).toHaveAttribute('data-wf-page', '2');
  await expect(root).toHaveAttribute('data-wf-count', '45');
  await anchorOnSecondPage();
  expect(secondPageIds).toContain(await readViewportAnchor());

  const reorderedBefore = refreshBodies.length;
  const reorderedResponse = page.waitForResponse(
    (response) => response.request().method() === 'POST' && response.url().includes('/api/waterfall/refresh'),
  );
  const reorderedRoundId = completeRound({ reordered: true });
  await page.evaluate(
    async ({ artistId, roundId }) => {
      const root = document.querySelector('#app').__vue__;
      await root.$similarity.handleWaterfallEvent({ kind: 'similarity-complete', artistId, roundId });
    },
    { artistId: seed.artistId, roundId: reorderedRoundId },
  );
  const reorderedPayload = await (await reorderedResponse).json();
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

  const reorderedFresh = refreshBodies.slice(reorderedBefore);
  expect(reorderedFresh.length).toBe(1);
  expect(reorderedFresh[0]).not.toHaveProperty('anchorWorkId');
  expect(reorderedPayload.page).toBe(1);
  expect(reorderedPayload.anchor).toBeNull();
  expect(await page.evaluate(() => window.scrollY), '重排完成同样回顶').toBe(0);
});
