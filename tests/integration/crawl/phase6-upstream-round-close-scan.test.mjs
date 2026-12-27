import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createPublishing } from '../../../src/server/crawl/publishing.js';

// 第6阶段抓取零 done / 关轮成本：真实 publishing.afterTask 在轮次可信终止时进入
// counters.roundSnapshot。每个 P 作品的页事实都必须扫一遍全部任务事件，但不应由每个
// 作品各自重新列举全部 crawl_task。本用例用 24 个 P 作品与 1 个真实 done 任务计数，
// 断言关轮不得退化为 O(作品数 × 任务数) 的全量任务扫描。
test('phase6 upstream: closing one round must not enumerate all crawl tasks once per P work', async context => {
  const crawl = setupCrawl(context);
  const versions = createVersions(crawl.db);
  const round = crawl.rounds.ensureStartupRound();
  const task = crawl.scheduler.ensureTask({
    roundId: round.id,
    artistId: 1,
    scope: 'full_history',
  }).task;

  const works = 24;
  for (let workId = 1; workId <= works; workId += 1) {
    crawl.db.prepare('INSERT INTO work (id, created_at) VALUES (?, ?)').run(workId, round.started_at);
    crawl.repository.recordWork({
      roundId: round.id,
      source: 'P',
      workId,
      artistId: 1,
      releaseState: 'released',
      now: round.started_at,
    });
    versions.insertVersion({
      workId,
      source: 'P',
      sourcePid: String(workId),
      resolution: '100x100',
      pageKey: 'p0',
      pageBasis: 'pages_response',
      now: round.started_at + 1,
    });
    crawl.repository.recordPageFact({
      taskId: task.id,
      workId,
      ts: round.started_at + 2,
      kind: 'page_facts_known',
    });
  }
  crawl.scheduler.complete(task.id);
  crawl.gates.markScanComplete(round.id);

  const listAllTasks = crawl.repository.listAllTasks;
  const listTaskEvents = crawl.repository.listTaskEvents;
  let taskEnumerations = 0;
  let eventEnumerations = 0;
  crawl.repository.listAllTasks = (...args) => {
    taskEnumerations += 1;
    return listAllTasks(...args);
  };
  crawl.repository.listTaskEvents = (...args) => {
    eventEnumerations += 1;
    return listTaskEvents(...args);
  };

  const publishing = createPublishing({
    repository: crawl.repository,
    gates: crawl.gates,
    rounds: crawl.rounds,
    isImportPending: () => false,
  });
  publishing.afterTask(task);

  assert.equal(crawl.repository.getRound(round.id).status, 'closed');
  assert.ok(
    taskEnumerations <= 2,
    `round close enumerated all tasks ${taskEnumerations} times for ${works} works; expected a shared/scoped read`,
  );
  assert.ok(
    eventEnumerations <= works,
    `round close enumerated task events ${eventEnumerations} times; expected at most one per work`,
  );
});
