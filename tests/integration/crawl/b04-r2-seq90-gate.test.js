// B04-R2/R3/R6（方案 §1.2 行 90/594/1081「指向本批」部分）：门控本体＝crawl/gates.js（唯一实现）。
// 承接 B02 seq 90「新发现作品先过 GM-324/325 门控再入流」与 seq 594「补扫作品照常过门控、
// 不产生未过门控入流」：B02 既有启动查新用例 tests/integration/platform/refresh.test.js:143
// （「90(4) …未过门控不提前入流的门控本体归 B04（登记）」）把门控判定交接给本批；
// 本用例以同一启动查新链（ensureStartupRound 启动查新轮＋fetchRecords 注入样本）注入「未过门槛样本」
// （相似度回执 ok:false），断言不提前入流；
// R3 在同一用例内加补扫前置，不另建第二套门控；R6 与 seq 90 同组互认，以同一运行证据
// 覆盖两行、不双计（只登记，不新建用例）。前台两类（预览/下载）发起方在 B05/B06，本批不代验。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';

// 未过门槛样本：相似度回执失败（GM-324/325 门控的唯一输入，gates.applySimilarity 一处判定）。
const NOT_PASSED = new Set(['20', '30']);
const similarity = async (ref) => ({ ok: !NOT_PASSED.has(String(ref.sourcePid)) });

test('B04-R2/B04-R3/B04-R6 启动查新新发现作品与补扫作品先过 GM-324/325 门控再入流；未过门槛样本不提前入流', async (t) => {
  const crawl = setupCrawl(t);
  // 扫描/检索期间观测「不提前成卡」：每次封面被调时整库 released 行数。
  const releasedDuringScan = [];
  const pairs = {
    findRecord: () => null,
    cover: async () => {
      releasedDuringScan.push(
        crawl.db.prepare("SELECT COUNT(*) AS n FROM crawl_work WHERE release_state IN ('released','partial_released')").get().n,
      );
      return { ok: true };
    },
    similarity,
  };

  // R3 补扫前置：历史补扫轮（full-rescan）带回未过门槛样本 30；与启动查新共用同一 crawl.gates。
  const backfillRound = crawl.rounds.openRescanRound();
  const backfillTask = crawl.scheduler.ensureTask({ roundId: backfillRound.id, artistId: 1, scope: 'full_history' }).task;
  await createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(30)],
    pairs,
  }).executeTask(backfillTask);
  assert.equal(crawl.gates.releaseSet(backfillRound.id).length, 0, 'B04-R3：补扫未过门槛样本不提前入流');
  assert.equal(crawl.gates.pendingSet(backfillRound.id).length, 1, 'B04-R3：补扫样本留待发布集合（gate_pending）');

  // R2 启动查新：新发现作品 10（过门控）与 20（未过门槛样本）。
  const startupRound = crawl.rounds.ensureStartupRound();
  const startupTask = crawl.scheduler.ensureTask({ roundId: startupRound.id, artistId: 2, scope: 'incremental' }).task;
  await createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u2', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(10), yRecord(20)],
    pairs,
  }).executeTask(startupTask);

  // 门控判定＝crawl/gates.js 唯一实现（releaseSet/pendingSet 同一读面覆盖启动查新与补扫两路径，不双计）。
  assert.ok(releasedDuringScan.length > 0, 'B04-R2：扫描/检索期间确有候选处理');
  assert.ok(releasedDuringScan.every((n) => n === 0), 'B04-R2：扫描/检索期间仅存候选，不提前成卡');
  assert.equal(crawl.gates.releaseSet(startupRound.id).length, 1, 'B04-R2：仅过门控的新发现作品入流');
  assert.equal(crawl.gates.pendingSet(startupRound.id).length, 1, 'B04-R2：未过门槛样本不提前入流');
  assert.equal(crawl.gates.releaseSet(backfillRound.id).length, 0, 'B04-R3：补扫全程不产生未过门控入流');
  // R6：与 seq 90 同组用例互认，以本用例同一运行证据覆盖两行（见 m6-closeout.md 登记），不另建用例。
});
