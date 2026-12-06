// CLOSING-27 / GM-138 / GM-324—327：同轮已完成画师先发布，不等待其他画师；
// 同画师未完成任务（含重扫）仍阻断该画师；启动扫描补发既有已完成任务的作品。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';
import { createCrawlStartup } from '../../../src/server/crawl/startup.js';

test('1098 completed artist publishes while a sibling task in the same round is still queued', async (t) => {
  const crawl = setupCrawl(t);
  const engine = createTestEngine(crawl, {
    accountsOf: (artistId) => [{ platform: 'Y', accountUid: `u${artistId}`, firstFullDone: 1 }],
    fetchRecords: async (platform, uid) => (uid === 'u1' ? [yRecord(10), yRecord(11)] : [yRecord(20)]),
  });
  const round = crawl.rounds.ensureStartupRound();
  const first = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' }).task;
  const second = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 2, scope: 'incremental' }).task;

  await engine.executeTask(first);
  const released = crawl.gates.releaseSet(round.id);
  assert.deepEqual(released.map(({ artist_id }) => artist_id), [1, 1], '已完成画师先发布');
  assert.ok(released.every(({ release_state }) => release_state === 'released'));
  assert.equal(crawl.repository.getTask(second.id).status, 'queued', '兄弟任务未运行');
  assert.equal(crawl.repository.getRound(round.id).status, 'running', '整轮未完成不关闭');
  assert.equal(crawl.repository.countPendingWorks(round.id), 0);

  await engine.executeTask(second);
  assert.deepEqual(crawl.gates.releaseSet(round.id).map(({ artist_id }) => artist_id), [1, 1, 2]);
  assert.equal(crawl.repository.getRound(round.id).status, 'closed', '全部完成且无残留才关闭');
});

test('1098 startup sweep publishes an already-done task while a sibling task stays running', async (t) => {
  const crawl = setupCrawl(t);
  const engine = createTestEngine(crawl, {
    accountsOf: () => [],
    fetchRecords: async () => { throw new Error('sweep must not fetch'); },
  });
  const round = crawl.rounds.ensureStartupRound();
  crawl.repository.setRoundStatus(round.id, 'running');
  const done = crawl.repository.createTask({
    roundId: round.id, artistId: 1, tier: 1, scope: 'incremental', now: crawl.clock(),
  });
  const running = crawl.repository.createTask({
    roundId: round.id, artistId: 2, tier: 1, scope: 'incremental', now: crawl.clock(),
  });
  crawl.repository.updateTask(done.id, { status: 'done' });
  crawl.repository.updateTask(running.id, { status: 'running' });
  const work = crawl.gates.submitCandidate({ roundId: round.id, source: 'Y', workId: 101, artistId: 1 });
  crawl.repository.appendTaskEvent({
    taskId: done.id, ts: crawl.clock(), kind: 'pair',
    detail: { workId: work.work_id, source: 'Y', sourcePid: '10', coverOk: true, similarityOk: true },
  });

  await engine.runTasks();
  assert.equal(crawl.gates.releaseSet(round.id).length, 1, '启动补发既有已完成任务的作品');
  assert.equal(crawl.repository.getRound(round.id).status, 'running', '仍有进行中任务不关闭');
  assert.equal(crawl.repository.getTask(running.id).status, 'running');
});

test('1098 an unsettled task for the same artist still blocks that artist (manual rescan)', async (t) => {
  const crawl = setupCrawl(t);
  const engine = createTestEngine(crawl, {
    accountsOf: () => [],
    fetchRecords: async () => { throw new Error('sweep must not fetch'); },
  });
  const round = crawl.rounds.openRescanRound();
  crawl.repository.setRoundStatus(round.id, 'running');
  const incremental = crawl.repository.createTask({
    roundId: round.id, artistId: 1, tier: 1, scope: 'incremental', now: crawl.clock(),
  });
  const rescan = crawl.repository.createTask({
    roundId: round.id, artistId: 1, tier: 1, scope: 'full_history', now: crawl.clock(),
  });
  crawl.repository.updateTask(incremental.id, { status: 'done' });
  crawl.repository.updateTask(rescan.id, { status: 'running' });
  const work = crawl.gates.submitCandidate({ roundId: round.id, source: 'Y', workId: 201, artistId: 1 });
  crawl.repository.appendTaskEvent({
    taskId: incremental.id, ts: crawl.clock(), kind: 'pair',
    detail: { workId: work.work_id, source: 'Y', sourcePid: '20', coverOk: true, similarityOk: true },
  });

  await engine.runTasks();
  assert.equal(crawl.gates.releaseSet(round.id).length, 0, '同画师重扫未完成，不发布');
  assert.equal(crawl.gates.pendingSet(round.id)[0].release_state, 'candidate');
});

test('1098 startup registration does not re-block a done artist when its new scan fails upstream', async (t) => {
  const crawl = setupCrawl(t);
  const round = crawl.rounds.ensureStartupRound();
  crawl.repository.setRoundStatus(round.id, 'running');
  const done = crawl.repository.createTask({
    roundId: round.id, artistId: 7, tier: 1, scope: 'incremental', now: crawl.clock(),
  });
  crawl.repository.updateTask(done.id, { status: 'done' });
  for (const pid of [301, 302]) {
    const work = crawl.gates.submitCandidate({ roundId: round.id, source: 'Y', workId: pid, artistId: 7 });
    crawl.repository.appendTaskEvent({
      taskId: done.id, ts: crawl.clock(), kind: 'pair',
      detail: { workId: work.work_id, source: 'Y', sourcePid: String(pid), coverOk: true, similarityOk: true },
    });
  }
  const identityRepo = {
    getFetchScope: (artistId) => (artistId === 7 ? { artist_id: 7 } : null),
    listAccounts: (artistId) => (artistId === 7 ? [{ platform: 'Y', accountUid: 'u7', first_full_done: 1 }] : []),
    listFetchScope: () => [7],
  };
  const startup = createCrawlStartup({
    rounds: crawl.rounds, identityRepo, scheduler: crawl.scheduler, queue: crawl.queue,
    publish: () => {}, wake: () => {},
  });
  startup.register();
  const registered = crawl.repository.findActiveTaskByArtist(7);
  assert.equal(registered.status, 'queued', '启动登记为已完成画师新建本次增量任务');

  const engine = createTestEngine(crawl, {
    accountsOf: (artistId) => (artistId === 7 ? [{ platform: 'Y', accountUid: 'u7' }] : []),
    fetchRecords: async () => { throw new Error('upstream unavailable'); },
  });
  await engine.runTasks();

  assert.deepEqual(
    crawl.gates.releaseSet(round.id).map(({ artist_id }) => artist_id), [7, 7],
    '上游失败仍发布已持久化完成的合法候选',
  );
  assert.notEqual(crawl.repository.getTask(registered.id).status, 'done', '本次增量任务未成功');
  assert.ok(
    crawl.repository.listTaskEvents(registered.id).some(
      (event) => event.kind === 'failure' && event.detail.reason === 'upstream unavailable',
    ),
    '上游不可用如实落失败事件',
  );
  assert.equal(crawl.repository.getRound(round.id).status, 'running', '失败残留不关轮');
});

test('1098 interrupted scan restored to queued keeps its candidates unpublished until the scan completes', async (t) => {
  const crawl = setupCrawl(t);
  const round = crawl.rounds.ensureStartupRound();
  crawl.repository.setRoundStatus(round.id, 'running');
  const done = crawl.repository.createTask({
    roundId: round.id, artistId: 9, tier: 1, scope: 'incremental', now: crawl.clock(),
  });
  crawl.repository.updateTask(done.id, { status: 'done' });
  const completed = crawl.gates.submitCandidate({ roundId: round.id, source: 'Y', workId: 401, artistId: 9 });
  crawl.repository.appendTaskEvent({
    taskId: done.id, ts: crawl.clock(), kind: 'pair',
    detail: { workId: completed.work_id, source: 'Y', sourcePid: '401', coverOk: true, similarityOk: true },
  });

  const interrupted = crawl.repository.createTask({
    roundId: round.id, artistId: 9, tier: 1, scope: 'full_history', now: crawl.clock(),
  });
  crawl.repository.updateTask(interrupted.id, {
    status: 'running', progressJson: '{"account":0,"record":1}',
  });
  const unfinished = crawl.gates.submitCandidate({ roundId: round.id, source: 'Y', workId: 402, artistId: 9 });
  crawl.repository.appendTaskEvent({
    taskId: interrupted.id, ts: crawl.clock(), kind: 'pair',
    detail: { workId: unfinished.work_id, source: 'Y', sourcePid: '402', coverOk: true, similarityOk: true },
  });

  const identityRepo = {
    getFetchScope: (artistId) => (artistId === 9 ? { artist_id: 9 } : null),
    listAccounts: (artistId) => (artistId === 9 ? [{ platform: 'Y', accountUid: 'u9', first_full_done: 0 }] : []),
    listFetchScope: () => [9],
  };
  createCrawlStartup({
    rounds: crawl.rounds, identityRepo, scheduler: crawl.scheduler, queue: crawl.queue,
    publish: () => {}, wake: () => {},
  }).register();
  assert.equal(crawl.repository.getTask(interrupted.id).status, 'queued', '中断任务恢复为排队');
  assert.equal(
    crawl.repository.getTask(interrupted.id).progress_json, '{"account":0,"record":1}',
    '恢复保留已持久化游标',
  );

  let upstream = async () => { throw new Error('audit upstream unavailable'); };
  const engine = createTestEngine(crawl, {
    accountsOf: (artistId) => (artistId === 9 ? [{ platform: 'Y', accountUid: 'u9' }] : []),
    fetchRecords: (...args) => upstream(...args),
  });

  await engine.runTasks();
  assert.deepEqual(crawl.gates.releaseSet(round.id), [], '未完成扫描前该画师候选不得成卡');
  assert.equal(crawl.repository.getWork(unfinished.id).release_state, 'candidate', '未完成扫描的作品仍为候选');
  assert.equal(crawl.repository.getWork(completed.id).release_state, 'candidate', '同画师候选一并等待扫描完成');
  assert.equal(crawl.repository.getRound(round.id).status, 'running', '未完成扫描不关轮');

  upstream = async () => [];
  await engine.runTasks();
  assert.deepEqual(
    crawl.gates.releaseSet(round.id).map(({ work_id }) => work_id).sort((a, b) => a - b), [401, 402],
    '扫描完成后已持久化回执的候选一并发布',
  );
  assert.equal(crawl.repository.getRound(round.id).status, 'closed', '全部完成且无残留才关闭');
});
