// B05 M5 整改 r5c（R2-B06/N-04）e2e：真实装配路径下「页面订阅成立」必须可运行地成立。
// 一审 r4 的实测口径是真实 main.js + 真实 dist/web + Chrome：页面 offApplied 是 undefined、
// 触发完成事件后 /api/waterfall* 请求增量 0。本用例就是那条路径的正向断言（不做文本级断言）：
//   ① 经 main.js 的装配顺序挂载后，WaterfallPage.offApplied 是函数（整改前是 undefined）；
//   ② 触发一次 similarity-complete 完成事件，页面产生真实刷新请求 POST /api/waterfall/refresh；
//   ③ 该完成事实被真正应用（游标落 localStorage），不是「被当成已应用后静默丢弃」。
// 夹具＝waterfall-env（进程内真实服务＋临时真库＋dist/web 真实打包），相似轮经既有域内真实写者。
import { test, expect } from '@playwright/test';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';

let env;
let seed;

test.beforeAll(async () => {
  env = await startWaterfallEnv();
  seed = await seedWaterfall(env, { count: 6 });
  // 真实走完一轮相似（running → completed）：完成事实带 completedSeq 与 reordered
  seed.completedRound = env.seed.cluster({ artistId: seed.artistId, workIds: seed.workIds.slice(1, 4) });
});

test.afterAll(async () => {
  await env.close();
});

test('688/1041 真实装配下页面订阅成立，完成事件驱动一次真实刷新', async ({ page }) => {
  const refreshRequests = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().includes('/api/waterfall/refresh')) {
      refreshRequests.push(request.url());
    }
  });
  // 会话的勾选范围来自面板读取面（GET /api/artist-panel）：等它落地，完成事件才落在范围内
  const panelRead = page.waitForResponse((response) => response.url().includes('/api/artist-panel'));
  await page.goto(env.baseUrl);
  await expect(page.getByTestId('waterfall-page')).toBeVisible();
  await expect(page.locator('[data-testid^="waterfall-item-"]').first()).toBeVisible();
  await panelRead;

  const subscribed = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="waterfall-page"]');
    const vm = el && el.__vue__;
    return { hasVm: Boolean(vm), offApplied: vm ? typeof vm.offApplied : null };
  });
  expect(subscribed.hasVm).toBe(true);
  expect(subscribed.offApplied).toBe('function');

  const before = refreshRequests.length;
  await page.evaluate(
    (payload) => {
      const root = document.querySelector('#app').__vue__;
      return root.$similarity.handleWaterfallEvent({ kind: 'similarity-complete', ...payload });
    },
    { artistId: seed.artistId, roundId: seed.completedRound.roundId },
  );
  await expect.poll(() => refreshRequests.length, { message: '完成事件应驱动页面刷新' }).toBeGreaterThan(before);

  const cursor = await page.evaluate(
    (artistId) => localStorage.getItem(`similarity_cursor_${artistId}`),
    seed.artistId,
  );
  expect(cursor).not.toBeNull();
});
