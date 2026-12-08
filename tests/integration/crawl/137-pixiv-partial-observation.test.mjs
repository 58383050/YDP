// 137/139/140/142（G-CAND-144/146/147/149）：部分 UID 的观测不得被解释为整来源结论；
// 未发请求的失败不得标列表证据；候选 ID 列表到达即成为本轮真实事实（不等逐作品详情）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';
import { createSettlement } from '../../../src/server/crawl/settlement.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createCounters } from '../../../src/server/crawl/counters.js';
import { createTaskView } from '../../../src/server/crawl/task-view.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';

function viewOf(crawl, accounts) {
  const counters = createCounters({
    repository: crawl.repository,
    settlement: createSettlement({
      repository: crawl.repository,
      listVersions: createVersions(crawl.db).listByWork,
    }),
  });
  return createTaskView({
    db: crawl.db,
    repository: crawl.repository,
    counters,
    artistName: () => 'Artist',
    clock: crawl.clock,
    accountsOf: () => accounts,
  });
}

function startTask(crawl) {
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  return { round, task };
}

const pRowOf = (crawl, taskId, accounts) =>
  viewOf(crawl, accounts).taskDetail(taskId).sourceProgress.find((row) => row.key === 'P');

const pRecord = (pid) => ({
  source: 'P',
  sourcePid: String(pid),
  originUrl: `https://www.pixiv.net/artworks/${pid}`,
  pages: [{ resolution: '10x20' }],
  basicDetail: true,
  pagesComplete: 1,
  pagesTotal: 1,
  onlineValidDetail: true,
});

async function waitFor(predicate) {
  for (let i = 0; i < 200; i += 1) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error('waitFor_timeout');
}

test('137 已观测 UID 42 与未观测 UID 43 并存时聚合只能是待确认，不得冒充整来源结论', async (t) => {
  const crawl = setupCrawl(t);
  const accounts = [{ platform: 'P', accountUid: '42' }, { platform: 'P', accountUid: '43' }];
  const requested = [];
  const engine = createTestEngine(crawl, {
    accountsOf: () => accounts,
    fetchRecords: async (platform, uid) => {
      requested.push(uid);
      throw Object.assign(new Error('profile_all_failed:http_404'), { outcome: 'http_404', listReached: true });
    },
  });
  const { task } = startTask(crawl);
  await engine.executeTask(task);

  // 42 的列表 404 中止了本轮取数，43 从未发请求。
  assert.deepEqual(requested, ['42']);
  const p = pRowOf(crawl, task.id, accounts);
  assert.equal(p.aggregateState, 'pending', '部分 UID 未观测不得给出全 404');
  assert.equal(p.reason, null, '整组不可证实时不给出原因');
  assert.equal(p.evidence, null);
  assert.equal(p.candidates, null, '缺一个 UID 的候选数时整体未知');
  assert.equal(p.processed, null);
  assert.deepEqual(p.uidStates, [
    { uid: '42', state: 'dead' }, { uid: '43', state: 'pending' },
  ]);
});

test('137 无授权在出网前失败：保留 no_credential 原因，不标 profile_all 证据', async (t) => {
  const crawl = setupCrawl(t);
  const accounts = [{ platform: 'P', accountUid: '42' }];
  let fetched = false;
  const engine = createTestEngine(crawl, {
    accountsOf: () => accounts,
    authorization: () => null,
    fetchRecords: async () => {
      fetched = true;
      return [];
    },
  });
  const { task } = startTask(crawl);
  await engine.executeTask(task);

  assert.equal(fetched, false, '无凭据不得发起取数');
  const p = pRowOf(crawl, task.id, accounts);
  assert.equal(p.aggregateState, 'pending');
  assert.equal(p.reason, 'no_credential', '具体原因不被抹成通用取数失败');
  assert.equal(p.evidence, null, '未到达列表接口不得标 profile_all');
  assert.deepEqual(p.uidStates, [{ uid: '42', state: 'pending' }]);
});

test('137 端口分配失败未发请求：不得用端口失败推断列表证据', async (t) => {
  const crawl = setupCrawl(t);
  const accounts = [{ platform: 'P', accountUid: '42' }];
  // 真请求链：池内没有任何合格端口 → run 直接返回 no_eligible_port，不发请求。
  const pool = createPortPool();
  let profileAllCalls = 0;
  const client = {
    origin: 'https://www.pixiv.net',
    async fetchProfileAll() {
      profileAllCalls += 1;
      return { ok: true, outcome: 'ok', result: { illustIds: [] } };
    },
    async fetchIllustPages() {
      throw new Error('must_not_fetch_pages');
    },
    async fetchIllust() {
      throw new Error('must_not_fetch_illust');
    },
  };
  const fetcher = createRecordFetcher({ clients: () => client, pool });
  const engine = createTestEngine(crawl, {
    accountsOf: () => accounts,
    fetchRecords: (platform, uid, auth) => fetcher.fetchAccountRecords(platform, uid, auth),
  });
  const { task } = startTask(crawl);
  await engine.executeTask(task);

  assert.equal(profileAllCalls, 0, '无合格端口不得发起列表请求');
  const p = pRowOf(crawl, task.id, accounts);
  assert.equal(p.reason, 'no_eligible_port');
  assert.equal(p.evidence, null, '端口分配失败不是列表接口观测证据');
  assert.equal(p.aggregateState, 'pending');
  assert.deepEqual(p.uidStates, [{ uid: '42', state: 'pending' }]);
});

test('137 候选 ID 列表先到、逐作品详情仍在途：候选总数已知且已处理 0，不是整段未知', async (t) => {
  const crawl = setupCrawl(t);
  const accounts = [{ platform: 'P', accountUid: '42' }];
  let releaseDetails = null;
  const engine = createTestEngine(crawl, {
    accountsOf: () => accounts,
    fetchRecords: async (_platform, _uid, _auth, options) => {
      await options.onCatalog([5, 6]);
      await new Promise((resolve) => { releaseDetails = resolve; });
      return [pRecord(5), pRecord(6)];
    },
  });
  const { task } = startTask(crawl);
  const running = engine.executeTask(task);
  await waitFor(() => releaseDetails != null);

  const p = pRowOf(crawl, task.id, accounts);
  assert.equal(p.candidates, 2, '候选总数来自已到达的列表接口');
  assert.equal(p.processed, 0);
  assert.equal(p.percent, 0);
  assert.equal(p.done, 'unfinished');
  assert.equal(p.aggregateState, 'ok');
  assert.equal(p.evidence, 'profile_all');

  releaseDetails();
  await running;
  const done = pRowOf(crawl, task.id, accounts);
  assert.equal(done.processed, 2);
  assert.equal(done.done, 'finished');
});

test('137 一个 UID 已走完、另一个仍在取数：整体不得显示完成与满进度', async (t) => {
  const crawl = setupCrawl(t);
  const accounts = [{ platform: 'P', accountUid: '42' }, { platform: 'P', accountUid: '43' }];
  let release43 = null;
  const engine = createTestEngine(crawl, {
    accountsOf: () => accounts,
    fetchRecords: async (_platform, uid) => {
      if (uid === '43') {
        await new Promise((resolve) => { release43 = resolve; });
        return [];
      }
      return [pRecord(5)];
    },
  });
  const { task } = startTask(crawl);
  const running = engine.executeTask(task);
  await waitFor(() => release43 != null);

  const p = pRowOf(crawl, task.id, accounts);
  assert.equal(p.done, 'unfinished');
  assert.equal(p.aggregateState, 'pending');
  assert.equal(p.candidates, null, '43 未观测时整体候选量未知');
  assert.equal(p.processed, null);
  assert.equal(p.percent, null);
  assert.deepEqual(p.uidStates, [
    { uid: '42', state: 'active' }, { uid: '43', state: 'pending' },
  ]);

  release43();
  await running;
  const done = pRowOf(crawl, task.id, accounts);
  assert.equal(done.done, 'finished');
  assert.equal(done.candidates, 1);
  assert.equal(done.processed, 1);
  assert.equal(done.percent, 100);
});
