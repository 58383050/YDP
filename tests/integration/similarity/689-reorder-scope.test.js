// B05 M5 整改 r15-03（二审 r9 F-03）：重排判定的比较范围＝本轮所属画师，与完成瞬间的勾选无关。
// 缺陷：runner 用「完成瞬间的勾选」做前后两次投影；画师在轮进行中被取消勾选时，投影把该画师
// 整体排除，前后都得空序 → 记 false，而本轮确实重排了（GM-319/320 要求按整条画师瀑布流判定）。
// 本用例走真 SQLite、真 runner／仓库／瀑布流全序投影／勾选仓库、真 HTTP 读面与真会话补取。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createWaterfallRoutes } from '../../../src/server/waterfall/routes.js';
import { createReveal } from '../../../src/server/waterfall/reveal.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';
import { createPairExecutor } from '../../../src/server/similarity/executor.js';
import { createSimilarityRunner } from '../../../src/server/similarity/runner.js';
import { createSimilarityDrive } from '../../../src/server/similarity/drive.js';
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';

async function waitFor(check, { timeout = 5000 } = {}) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await check()) return true;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return false;
}

// 四卡（postedAt 100..400，全序即 1,2,3,4）。卡 1↔4 相似时簇块 {1,4} 有定位时间 400，
// 落到末尾 → 本轮最终全序 [2,3,1,4]；无匹配时全序不变，用于防「恒真」。
// matching 用 1 基卡序号，避免依赖本地自增 workId。
async function runScenario(t, { matching, deselectOwner }) {
  const env = createWaterfallEnv(t);
  const ownerId = env.seed.artist({});
  const otherId = env.seed.artist({ selected: false });
  const round = env.seed.round();
  const workIds = [];
  for (let i = 1; i <= 4; i += 1) {
    const workId = env.seed.work({ source: 'Y', sourcePid: String(i), postedAt: i * 100 });
    env.seed.release({ roundId: round.id, artistId: ownerId, source: 'Y', workId });
    workIds.push(workId);
  }

  const repository = createSimilarityStores(env.db, { clock: env.clock });
  const similarityRead = repository.ports.read;
  const waterfall = createWaterfallDomain({
    db: env.db,
    identityRepo: env.identityRepo,
    crawlRepo: env.crawlRepo,
    libraryRepo: env.libraryRepo,
    adapterRegistry: env.adapterRegistry,
    similarityRead: () => similarityRead,
    clock: env.clock,
  });

  // 轮在飞时卡住第一对：此刻才允许改勾选，复现「轮进行中被取消勾选」。
  const ordinalOf = new Map(workIds.map((workId, index) => [workId, index + 1]));
  const matchedOrdinals = matching ? [...matching].sort((a, b) => a - b) : null;
  const isMatch = (left, right) =>
    matchedOrdinals != null &&
    ordinalOf.get(left) === matchedOrdinals[0] &&
    ordinalOf.get(right) === matchedOrdinals[1];
  let reached;
  const blockedAt = new Promise((resolve) => { reached = resolve; });
  let releaseGate;
  const gate = new Promise((resolve) => { releaseGate = resolve; });
  let firstPair = true;
  const executor = createPairExecutor({
    repository: repository.ports.executor,
    metricsOfPair: async (left, right) => [left[0], right[0]].sort((a, b) => a - b),
    comparePair: ([a, b]) => (isMatch(a, b) ? 'match' : 'no_match'),
    factsOf: async (pair) => {
      if (firstPair) {
        firstPair = false;
        reached();
        await gate;
      }
      return [
        { workId: pair.workId, pageKey: pair.pageKey, cover: Buffer.from([pair.workId]), coverState: 'ready' },
        { workId: pair.peerWorkId, pageKey: pair.peerPageKey, cover: Buffer.from([pair.peerWorkId]), coverState: 'ready' },
      ];
    },
  });

  const published = [];
  const runner = createSimilarityRunner({
    repository: repository.ports.runner,
    executor,
    publish: (detail) => published.push(detail),
    cardsOf: waterfall.repository.cardsOf,
    orderOf: waterfall.orderProjection.orderKeys,
    relatedRoundOf: () => round.id,
    roundSettledOf: () => true,
    warmAdmitted: () => {},
  });
  // 与组合根同型（wiring/similarity.js）：页对落账回调直接推进同一轮。
  executor.subscribePairCompleted((event) => runner.runPending({ artistId: event.artistId }));
  const drive = createSimilarityDrive({ runner, listSelection: () => env.identityRepo.listSelection() });
  const routes = createWaterfallRoutes({
    domain: waterfall,
    reveal: createReveal({ libraryRoot: () => env.libraryRepo.getConfig().libraryRoot }),
    drive,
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

  // 进页驱动是生产入口：开轮并立即推进，推进在第一对上被卡住。
  drive.onEntry();
  await blockedAt;

  // 缺陷触发条件：轮进行中把勾选改成本轮画师以外的集合。
  if (deselectOwner) {
    env.identityRepo.setSelection(ownerId, false);
    env.identityRepo.setSelection(otherId, true);
    assert.deepEqual(env.identityRepo.listSelection(), [otherId], '触发条件：本轮画师已不在勾选内');
  }

  releaseGate();
  // 完成入口不读勾选：在飞的链经页对落账回调续跑（组合根同一接线），勾选已改成别的画师。
  const completed = await waitFor(async () => {
    const fact = await getJson(`/api/waterfall/similarity/round?artistId=${ownerId}`).catch(() => null);
    return fact?.status === 'completed';
  });
  assert.ok(completed, '推进链必须完成该画师的 running 轮，即使它已不在勾选内');

  const stored = await getJson(`/api/waterfall/similarity/round?artistId=${ownerId}`);
  const completeEvent = published.find((detail) => detail.kind === 'similarity-complete');
  assert.ok(completeEvent, `完成事实必须发布，实得 ${JSON.stringify(published)}`);

  // 补取通知：重新勾选本轮画师，用已存游标 0 走真实补取读面。
  env.identityRepo.setSelection(ownerId, true);
  const notified = [];
  let selectionChanged = null;
  const cursorStore = new Map([[`similarity_cursor_${ownerId}`, '0']]);
  const session = createSimilaritySession({
    storage: {
      getItem: (key) => cursorStore.get(key) ?? null,
      setItem: (key, value) => cursorStore.set(key, value),
    },
    selectedArtists: () => env.identityRepo.listSelection(),
    subscribeSelectionChanged: (cb) => {
      selectionChanged = cb;
      return () => {};
    },
    notify: (detail) => notified.push(detail),
    fetchRound: async (artistId, roundId) => getJson(`/api/waterfall/similarity/round?artistId=${artistId}&roundId=${roundId}`),
    fetchSince: async (artistId, after) =>
      getJson(`/api/waterfall/similarity/rounds?artistId=${artistId}&afterCompletedSeq=${after ?? 0}`),
  });
  session.subscribeApplied(() => true);
  session.start();
  await selectionChanged();

  return { stored, completeEvent, notified };
}

test('689 轮进行中取消勾选：本轮重排仍记 true（库／事件／补取通知）', async (t) => {
  const { stored, completeEvent, notified } = await runScenario(t, { matching: [1, 4], deselectOwner: true });
  assert.equal(stored.reordered, true, '库中轮事实必须是本轮真实重排');
  assert.equal(completeEvent.reordered, true, '完成事件必须取本轮真实重排');
  assert.deepEqual(notified.map((detail) => [detail.roundId, detail.reordered]), [[stored.roundId, true]]);
});

test('689 保持勾选：本轮重排记 true（对照）', async (t) => {
  const { stored, completeEvent, notified } = await runScenario(t, { matching: [1, 4], deselectOwner: false });
  assert.equal(stored.reordered, true);
  assert.equal(completeEvent.reordered, true);
  assert.deepEqual(notified.map((detail) => [detail.roundId, detail.reordered]), [[stored.roundId, true]]);
});

test('689 本轮无换序：取消勾选也不得恒真（反例）', async (t) => {
  const { stored, completeEvent, notified } = await runScenario(t, { matching: null, deselectOwner: true });
  assert.equal(stored.reordered, false, '无簇的一轮不改全序：轮级事实必须为 false');
  assert.equal(completeEvent.reordered, false);
  assert.deepEqual(notified.map((detail) => [detail.roundId, detail.reordered]), [[stored.roundId, false]]);
});
