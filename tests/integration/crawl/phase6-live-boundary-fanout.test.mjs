import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';

// 第6阶段真实异常补证：一次任务执行中，每处理一个作品都会走到
// crawl/engine.js 的 scheduler.atBoundary。当前实现会在每个边界检查
// 全部排队任务，并对每个候选调用 accountsOf + JSON.parse(progress_json)。
// 真实实机已有 1700+ queued、345k works，不能只靠固定墙钟判断；
// 这里用真实 engine + scheduler + repository，记录每轮边界的实际调用量。
function queuedAccount(id) {
  return [{
    platform: 'D',
    accountUid: `d-${id}`,
    status: 'active',
    first_full_done: 1,
  }];
}

function activeAccount() {
  return [{
    platform: 'Y',
    accountUid: 'y-active',
    status: 'active',
    first_full_done: 1,
  }];
}

function runFixture(context, { queuedCount, records, activeTier }) {
  const crawl = setupCrawl(context, { isSelected: id => id === 1 ? false : true });
  const round = crawl.rounds.ensureStartupRound();
  let accountCalls = 0;
  let progressReads = 0;
  const accountsOf = id => {
    accountCalls += 1;
    return id === 1 ? activeAccount() : queuedAccount(id);
  };
  const originalGetTask = crawl.repository.getTask.bind(crawl.repository);
  crawl.repository.getTask = id => {
    if (id !== 1) progressReads += 1;
    return originalGetTask(id);
  };
  const originalQueuedPriorities = crawl.repository.queuedPriorities.bind(crawl.repository);
  let queuedScans = 0;
  let queuedRows = 0;
  crawl.repository.queuedPriorities = (...args) => {
    const rows = originalQueuedPriorities(...args);
    queuedScans += 1;
    queuedRows += rows.length;
    return rows;
  };

  const active = crawl.repository.createTask({
    roundId: round.id,
    artistId: 1,
    tier: activeTier,
    scope: 'incremental',
    now: crawl.clock(),
  });
  crawl.repository.updateTask(active.id, { status: 'running' });
  for (let index = 0; index < queuedCount; index += 1) {
    crawl.repository.createTask({
      roundId: round.id,
      artistId: 1000 + index,
      tier: 1,
      scope: 'incremental',
      now: crawl.clock(),
    });
  }

  const engine = createTestEngine(crawl, {
    accountsOf,
    fetchRecords: async () => Array.from({ length: records }, (_, index) => yRecord(20000 + index)),
    pairs: {
      findRecord: () => null,
      cover: async () => ({ ok: true }),
      similarity: async () => ({ ok: true }),
    },
  });
  return {
    crawl,
    engine,
    task: crawl.repository.getTask(active.id),
    counters: () => ({ accountCalls, progressReads, queuedScans, queuedRows }),
  };
}

test('phase6 live 真实边界不得为每个作品重扫全部排队任务（红态）', async context => {
  const records = 48;
  const queuedCount = 1703;
  const fixture = runFixture(context, { queuedCount, records, activeTier: 3 });
  await fixture.engine.executeTask(fixture.task);
  const counts = fixture.counters();
  const task = fixture.crawl.repository.getTask(fixture.task.id);
  context.diagnostic(`phase6 boundary counts ${JSON.stringify(counts)}`);

  assert.equal(task.status, 'done', '基准夹具必须真实跑完任务，不能以异常代替性能断言');
  assert.ok(
    counts.queuedScans <= 2,
    `每个作品边界不得重新枚举全部排队任务；实际 queuedPriorities=${counts.queuedScans}，`
      + `rows=${counts.queuedRows}，accountsOf=${counts.accountCalls}，getTask=${counts.progressReads}`,
  );
  assert.ok(
    counts.accountCalls <= queuedCount + records + 4,
    `跨站排队任务不应在每个作品边界重复读取账号；实际 accountsOf=${counts.accountCalls}，`
      + `queued=${queuedCount}，records=${records}`,
  );
  assert.ok(
    counts.progressReads <= queuedCount + records + 4,
    `同一排队任务的 progress_json 不应每个作品重读；实际 getTask=${counts.progressReads}`,
  );
});

test('phase6 live 已选 tier1 任务的边界快速放行（绿态对照）', async context => {
  const records = 8;
  const queuedCount = 200;
  const fixture = runFixture(context, { queuedCount, records, activeTier: 1 });
  await fixture.engine.executeTask(fixture.task);
  const counts = fixture.counters();
  assert.equal(fixture.crawl.repository.getTask(fixture.task.id).status, 'done');
  assert.equal(counts.queuedScans, 0, 'tier1 在 atBoundary 的既有快速返回必须保留');
  assert.ok(counts.accountCalls <= 2, 'tier1 任务不因排队任务数量产生额外账号读取');
});
