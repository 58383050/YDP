// 135—142/203：S04 任务详情的来源进度来自真实取数事实（真库 + 真 engine + 真 task-view）。
// 覆盖：Y 遍历/游标/冻结边界、Y/P 检查与保留独立、P 候选与已处理、P 聚合五态与逐 UID 三态、
// P 基本详情与逐页必要信息分开计数。统计口径仍只经 counters.js，本用例只读投影。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';
import { createSettlement } from '../../../src/server/crawl/settlement.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createCounters } from '../../../src/server/crawl/counters.js';
import { createTaskView } from '../../../src/server/crawl/task-view.js';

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

const pRecord = (pid, pages, extra = {}) => ({
  source: 'P',
  sourcePid: String(pid),
  originUrl: `https://www.pixiv.net/artworks/${pid}`,
  pages,
  ...extra,
});

test('135/136/137/141/142 Y 游标与冻结边界、检查/保留独立、P 候选进度与逐 UID 三态', async (t) => {
  const crawl = setupCrawl(t);
  const accounts = [{ platform: 'Y', accountUid: 'y1' }, { platform: 'P', accountUid: '42' }];
  const engine = createTestEngine(crawl, {
    accountsOf: () => accounts,
    fetchRecords: async (platform) => (platform === 'Y'
      ? [yRecord(9003), yRecord(9002), yRecord(9001)]
      : [pRecord(5, [{ resolution: '10x20' }], {
        onlineValidDetail: true, basicDetail: true, pagesComplete: 1, pagesTotal: 1,
      })]),
  });
  const { task } = startTask(crawl);
  await engine.executeTask(task);

  const detail = viewOf(crawl, accounts).taskDetail(task.id);
  const y = detail.sourceProgress.find((row) => row.key === 'Y');
  // 135：遍历结束/未结束/未知只按真实完成事实；游标＝最后处理的作品 ID；边界＝本轮最新作品 ID。
  assert.equal(y.done, 'finished');
  assert.equal(y.cursor, '9001');
  assert.equal(y.boundary, '9003');
  // 136：Y 检查/保留两项独立成值（3 条真实登记、无先前登记 → 保留 3），不被 P 的数字替代。
  assert.equal(y.checked, 3);
  assert.equal(y.retained, 3);

  const p = detail.sourceProgress.find((row) => row.key === 'P');
  // 137：候选总数＝profile/all 给出的真实候选数；已处理＝真实步进位置；百分比只在可算时给出。
  assert.equal(p.candidates, 1);
  assert.equal(p.processed, 1);
  assert.equal(p.percent, 100);
  assert.equal(p.done, 'finished');
  // 141：逐 UID 只给三态；列表接口成功＝active。
  assert.deepEqual(p.uidStates, [{ uid: '42', state: 'active' }]);
  // 142：逐 UID 不带候选数（否定型），画师整体候选数仍保留。
  for (const row of p.uidStates) assert.deepEqual(Object.keys(row).sort(), ['state', 'uid']);
  assert.equal(typeof p.candidates, 'number');
});

test('139/140 P 聚合全 404 如实标观察原因与核对时间，Y 状态独立不串值', async (t) => {
  const crawl = setupCrawl(t);
  const accounts = [{ platform: 'Y', accountUid: 'y1' }, { platform: 'P', accountUid: '42' }];
  const engine = createTestEngine(crawl, {
    accountsOf: () => accounts,
    fetchRecords: async (platform) => {
      if (platform === 'P') {
        throw Object.assign(new Error('profile_all_failed:http_404'), { outcome: 'http_404', listReached: true });
      }
      return [yRecord(9101)];
    },
  });
  const { task } = startTask(crawl);
  await engine.executeTask(task);

  const detail = viewOf(crawl, accounts).taskDetail(task.id);
  const p = detail.sourceProgress.find((row) => row.key === 'P');
  assert.equal(p.aggregateState, 'all_404', '列表接口 404 只作为观察，不升级为注销结论');
  assert.equal(p.reason, 'http_404');
  assert.equal(p.evidence, 'profile_all');
  assert.equal(Number.isInteger(p.checkedAt), true, '核对时间取真实观测时刻');
  assert.equal(p.done, 'unfinished', '取数失败＝该来源遍历未结束，不是完成');
  assert.deepEqual(p.uidStates, [{ uid: '42', state: 'dead' }]);

  const y = detail.sourceProgress.find((row) => row.key === 'Y');
  assert.equal(y.aggregateState, 'ok', 'P 异常不推广为 Y 失败');
  assert.equal(y.done, 'finished');
  assert.notEqual(y.aggregateState, p.aggregateState);
});

test('203 基本 PID 详情与逐页必要信息分开：5 页得 4 页显示 4/5 而非 5/5', async (t) => {
  const crawl = setupCrawl(t);
  const accounts = [{ platform: 'P', accountUid: '42' }];
  const pages = [
    { resolution: '10x20' }, { resolution: '10x20' }, { resolution: '10x20' },
    { resolution: '10x20' }, { resolution: null },
  ];
  const engine = createTestEngine(crawl, {
    accountsOf: () => accounts,
    fetchRecords: async () => [pRecord(77, pages, {
      basicDetail: true, pagesComplete: 4, pagesTotal: 5, onlineValidDetail: false,
    })],
  });
  const { task } = startTask(crawl);
  await engine.executeTask(task);

  const p = viewOf(crawl, accounts).taskDetail(task.id).sourceProgress.find((row) => row.key === 'P');
  assert.equal(p.basicDetail, 1, '一个 PID 只计一个基本详情');
  assert.deepEqual(p.pageInfo, { complete: 4, total: 5 }, '不得写成 5/5');
  assert.equal(p.validDetail, 0, '全页齐备口径仍是 0（两项事实不互相冒充）');
});
