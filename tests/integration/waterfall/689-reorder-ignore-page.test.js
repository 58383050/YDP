// B05 M5 整改 r14-b04（GM-319/320，二审 r7 阻断 2）：重排事实＝整条画师瀑布流的轮级事实，
// 与任何浏览文档当前载入的页片无关。本用例用真库真 HTTP 复现 R7-02：
// 全序不变（41 卡，轮内无簇）→ 页面只载第 2 页、完成时回第 1 页（页片从 [41] 变成 [1…40]），
// 通知仍必须是 reordered=false，因为本轮全序没有变。
// 轮事实经生产写面落库（repository.completeRound 的 decide 判 false，与 runner 在无簇、
// 无换序时的取值同源）；runner→事实的链条由 688-order-change 用例覆盖，本用例只证前端不比较页片。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createWaterfallRoutes } from '../../../src/server/waterfall/routes.js';
import { createReveal } from '../../../src/server/waterfall/reveal.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';

test('689 页片回顶不算重排：真 HTTP 翻到第 2 页再回第 1 页，通知仍取本轮事实 false', async (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  // 41 张＝两页（PAGE_SIZE=40）：第 2 页只有 1 张，页片与第 1 页无交集。
  const workIds = [];
  for (let i = 1; i <= 41; i += 1) {
    const workId = env.seed.work({ source: 'Y', sourcePid: String(i), postedAt: i * 10 });
    env.seed.release({ roundId: round.id, artistId, source: 'Y', workId });
    workIds.push(workId);
  }

  const repository = createSimilarityStores(env.db, { clock: env.clock });
  const similarity = repository.ports.read;
  const waterfall = createWaterfallDomain({
    db: env.db,
    identityRepo: env.identityRepo,
    crawlRepo: env.crawlRepo,
    libraryRepo: env.libraryRepo,
    adapterRegistry: env.adapterRegistry,
    similarityRead: () => similarity,
    clock: env.clock,
  });
  const routes = createWaterfallRoutes({
    domain: waterfall,
    reveal: createReveal({ libraryRoot: () => env.libraryRepo.getConfig().libraryRoot }),
  });
  const server = http.createServer(createHandler({ routes, staticRoot: env.dir }));
  const port = await listenFree(server);
  const origin = `http://127.0.0.1:${port}`;
  t.after(() => new Promise((resolve) => {
    server.closeAllConnections();
    server.close(resolve);
  }));
  const getJson = async (path) => {
    const res = await fetch(`${origin}${path}`);
    assert.equal(res.status, 200, `${path} 必须 200`);
    return res.json();
  };

  // 轮事实经生产写面完成：本轮无簇（build 给空），全序与完成前完全一致（decide 给 false）。
  const started = repository.rounds.startRound({
    artistId,
    cards: workIds.map((workId) => ({ workId, pageKey: null })),
    relatedRoundId: null,
  });
  const done = repository.commit.completeRound({ roundId: started.roundId, build: () => [], decide: () => false });
  assert.deepEqual(done, { reordered: false });
  const completed = await getJson(`/api/waterfall/similarity/round?artistId=${artistId}`);
  assert.equal(completed.status, 'completed');
  assert.equal(completed.reordered, false, '无簇的一轮不改全序：轮级事实必须为 false');
  assert.equal(completed.clusters.length, 0);

  // 页面侧：第 1 页 → 第 2 页；完成回第 1 页。页片内容确实换了一套。
  const firstPage = await getJson('/api/waterfall');
  assert.equal(firstPage.page, 1);
  assert.equal(firstPage.items.length, 40);
  const secondPage = await getJson(
    `/api/waterfall/page?viewId=${encodeURIComponent(firstPage.viewId)}&version=${firstPage.version}&page=2`,
  );
  assert.equal(secondPage.page, 2);
  assert.deepEqual(secondPage.items.map((item) => item.workId), [workIds[40]]);
  const refreshed = await fetch(`${origin}/api/waterfall/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ viewId: firstPage.viewId }),
  }).then((res) => res.json());
  assert.equal(refreshed.page, 1);
  assert.equal(refreshed.items.length, 40);
  assert.notDeepEqual(
    refreshed.items.map((item) => item.workId),
    secondPage.items.map((item) => item.workId),
    '页片确实从第 2 页换成第 1 页（R7-02 的原始触发条件）',
  );

  // 会话消费真实完成事实：reordered 只取本轮事实，页片怎么换都不参与。
  // 会话没有任何可见序入口（见 tests/unit/web/689-document-reorder.test.js 的
  // provideSequence === undefined），页片那两次换动（第 2 页 [41] → 完成回第 1 页 [1…40]，
  // 正是 R7-02 被判成重排的那次变化）无从进入判定；若将来有人恢复「前后比较可见序」，
  // 本用例立刻变红。
  const notified = [];
  const session = createSimilaritySession({
    // 684 ①：无游标 ⇒ 只建基线、不消费；本例证通知取本轮事实，起点是已建立的水位 0。
    storage: { getItem: () => '0', setItem: () => {} },
    selectedArtists: () => [artistId],
    notify: (detail) => notified.push(detail),
    fetchRound: async (id, roundId) => getJson(`/api/waterfall/similarity/round?artistId=${id}&roundId=${roundId}`),
    fetchSince: async () => ({ rounds: [], nextCompletedSeq: completed.completedSeq }),
  });
  session.subscribeApplied(() => true);
  await session.handleWaterfallEvent({ kind: 'similarity-started', artistId, roundId: completed.roundId });
  await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId, roundId: completed.roundId });

  assert.equal(notified.length, 1);
  assert.equal(notified[0].reordered, false, '页片从第 2 页回第 1 页不是重排：必须取本轮事实 false');
  assert.equal(notified[0].roundId, completed.roundId);
});
