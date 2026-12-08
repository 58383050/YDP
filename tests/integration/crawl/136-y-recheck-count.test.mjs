// 136（G-CAND-143）：Y 已检查的既有作品不得消失于「实际检查」；检查与筛选后保留是两个独立数值。
// 两轮取同一条有效 Y 作品：第二轮仍真实完成准入检查（checked=1），但没有新增（retained=0）；
// 检查事实不得借发布候选写入口改变本轮发布集合（第二轮不重新发布已成功配对的旧作）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';
import { createSettlement } from '../../../src/server/crawl/settlement.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createCounters } from '../../../src/server/crawl/counters.js';
import { createTaskView } from '../../../src/server/crawl/task-view.js';

test('136 Y 第二轮复查同一作品：实际检查 1、筛选后保留 0，两项均已知', async (t) => {
  const crawl = setupCrawl(t);
  const accounts = [{ platform: 'Y', accountUid: 'y1' }];
  const record = yRecord(9001);
  const engine = createTestEngine(crawl, {
    accountsOf: () => accounts,
    fetchRecords: async () => [record],
  });

  async function run() {
    const round = crawl.rounds.ensureStartupRound();
    const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
    await engine.executeTask(task);
    return task;
  }

  const firstTask = await run();
  const secondTask = await run();
  assert.notEqual(secondTask.id, firstTask.id);

  const counters = createCounters({
    repository: crawl.repository,
    settlement: createSettlement({
      repository: crawl.repository,
      listVersions: createVersions(crawl.db).listByWork,
    }),
  });
  const view = createTaskView({
    db: crawl.db,
    repository: crawl.repository,
    counters,
    artistName: () => 'Artist',
    clock: crawl.clock,
    accountsOf: () => accounts,
  });
  const y = view.taskDetail(secondTask.id).sourceProgress.find((row) => row.key === 'Y');
  assert.equal(y.checked, 1, '复查也是实际检查，不得退化为未知');
  assert.equal(y.retained, 0, '既有作品不重复计入新增');
  assert.equal(y.done, 'finished');
  assert.deepEqual(
    crawl.gates.releaseSet(secondTask.round_id).map((row) => row.work_id),
    [],
    '已成功配对的旧作只记检查事实，不重新进入本轮发布集合',
  );
});

test('136 第二轮复查经发布候选写入口会改变发布集合：同一作品两轮只发布一次', async (t) => {
  const crawl = setupCrawl(t);
  const accounts = [{ platform: 'Y', accountUid: 'y1' }];
  const record = yRecord(9001);
  const engine = createTestEngine(crawl, {
    accountsOf: () => accounts,
    fetchRecords: async () => [record],
  });

  async function run() {
    const round = crawl.rounds.ensureStartupRound();
    const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
    await engine.executeTask(task);
    return { round, task };
  }

  const first = await run();
  assert.equal(crawl.gates.releaseSet(first.round.id).length, 1, '首轮新作品正常进入发布集合');
  const second = await run();
  assert.notEqual(second.task.id, first.task.id);
  assert.deepEqual(crawl.gates.releaseSet(second.round.id), [], '第二轮不得重新发布同一旧作');
  assert.equal(crawl.repository.listWorksByRound(second.round.id)[0].release_state, 'checked');
});
