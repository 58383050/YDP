// 799：不打断正常下载，同批任务（含失败自动重试退避与重启恢复）全部结算后才集中展示待人工判断图片。
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../../../src/server/db.js';
import { createDownloadWiring } from '../../../src/server/wiring/download-domain.js';
import { restoreFixture, serveRestore, pngCard, until, goodImage, NOT_IMAGE } from './_fixture.js';

const submit = (call, cards) =>
  call('POST', '/api/restore/download', { items: cards.map(({ workId, pageKey }) => ({ workId, pageKey })) });
const listPending = async (call) => (await (await call('GET', '/api/restore/pending')).json()).items;

test('799 同批下载进行中不打断正常下载，且待确认项待全部任务结算后才集中呈现', async (t) => {
  let finish;
  const gate = new Promise((resolve) => { finish = resolve; });
  const good = await goodImage();
  const cards = [pngCard({ workId: 8301 }), pngCard({ workId: 8302 })];
  const f = restoreFixture(t, {
    cards,
    transfer: async (task) => ({ bytes: task.work_id === 8301 ? NOT_IMAGE : await gate }),
  });
  const call = await serveRestore(t, f);
  try {
    await submit(call, cards);
    await until(() => f.repo.listTasks().find((x) => x.work_id === 8301)?.status === 'aborted');
    await until(() => f.repo.listTasks().find((x) => x.work_id === 8302)?.status === 'running');

    assert.deepEqual(await listPending(call), [], '同批仍有正常任务运行时不提前暴露待确认项');
    assert.equal(f.published.some((d) => d.kind === 'restore-pending'), false);

    finish(good);
    await until(() => f.repo.listTasks().find((x) => x.work_id === 8302)?.status === 'completed');

    assert.deepEqual((await listPending(call)).map((p) => p.workId), [8301]);
    assert.equal(f.published.some((d) => d.kind === 'restore-pending'), true);
  } finally {
    finish(good);
  }
});

test('799 同批成员处于失败自动重试退避期间仍视为未结算，不提前暴露待确认项', async (t) => {
  const good = await goodImage();
  const cards = [pngCard({ workId: 9301 }), pngCard({ workId: 9302 })];
  let attempts = 0;
  const f = restoreFixture(t, {
    cards,
    transfer: async (task) => {
      if (task.work_id === 9301) return { bytes: NOT_IMAGE };
      if (++attempts === 1) throw new Error('download_http_503');
      return { bytes: good };
    },
  });
  const call = await serveRestore(t, f);
  assert.equal((await submit(call, cards)).status, 200);
  await until(() => f.repo.listTasks().some((x) => x.work_id === 9301 && x.status === 'aborted') && f.queue.length === 1);

  assert.deepEqual(await listPending(call), [], '9302 处于 failed 自动重试退避期间不得提前暴露 9301');
  assert.equal(f.published.some((d) => d.kind === 'restore-pending'), false);

  f.queue.shift()();
  await until(() => f.repo.listTasks().some((x) => x.work_id === 9302 && x.status === 'completed'));
  assert.deepEqual((await listPending(call)).map((p) => p.workId), [9301]);
  assert.equal(f.published.some((d) => d.kind === 'restore-pending'), true);
});

test('799 重启重建生产装配：持久 batch_id 仍在途时不提前暴露待确认项', async (t) => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const good = await goodImage();
  const cards = [pngCard({ workId: 9401 }), pngCard({ workId: 9402 })];
  const f = restoreFixture(t, {
    cards,
    transfer: async (task) => ({ bytes: task.work_id === 9401 ? NOT_IMAGE : await gate }),
  });
  const call = await serveRestore(t, f);
  try {
    assert.equal((await submit(call, cards)).status, 200);
    await until(() => f.repo.listTasks().some((x) => x.work_id === 9401 && x.status === 'aborted'));
    assert.deepEqual(await listPending(call), []);

    const db = openDatabase(path.join(f.dir, 'test.db'));
    try {
      const rebuilt = createDownloadWiring({
        db,
        dataDir: f.dir,
        library: f.library,
        identityRepo: null,
        waterfallOf: () => null,
        clients: () => null,
        clock: Date.now,
      });
      assert.deepEqual(rebuilt.restore.pending.list(), [], '新实例按持久 batch_id 同样拦截未结算批次');
    } finally {
      db.close();
    }
  } finally {
    release(good);
  }
});

test('799 同批复用既有在办任务（task_exists）期间仍拦截待确认项，直至该任务完成才集中暴露', async (t) => {
  let finish;
  const gate = new Promise((resolve) => { finish = resolve; });
  const good = await goodImage();
  const cards = [pngCard({ workId: 9701 }), pngCard({ workId: 9702 })];
  const f = restoreFixture(t, {
    cards,
    transfer: async (task) => ({ bytes: task.work_id === 9701 ? NOT_IMAGE : await gate }),
  });
  const call = await serveRestore(t, f);
  try {
    const already = await f.service.requestCard({ workId: 9702, pageKey: 'p0' });
    const res = await submit(call, cards);
    assert.equal(res.status, 200);
    const { items } = await res.json();
    assert.equal(items[1].taskId, already.task.id);
    assert.equal(items[1].reason, 'task_exists');

    await until(() => f.repo.listTasks().some((x) => x.work_id === 9701 && x.status === 'aborted'));
    assert.deepEqual(await listPending(call), [], '复用在办任务期间不得提前暴露 9701');
    assert.equal(f.published.some((d) => d.kind === 'restore-pending'), false);
  } finally {
    finish(good);
  }
  await until(() => f.repo.listTasks().some((x) => x.work_id === 9702 && x.status === 'completed'));
  assert.deepEqual((await listPending(call)).map((p) => p.workId), [9701]);
  assert.equal(f.published.some((d) => d.kind === 'restore-pending'), true);
});

test('799 同批含来源等待（source_deferred）成员：等待期与恢复入队期均拦截，待其结算或 400 永久释放后集中暴露', async (t) => {
  const { createDownloadUnitService } = await import('../../../src/server/download/service.js');
  const { createDeferredRequests } = await import('../../../src/server/download/deferred-request.js');
  const { createRestoreService } = await import('../../../src/server/restore/service.js');

  const cards = [pngCard({ workId: 9801 }), pngCard({ workId: 9802 })];
  const good = await goodImage();
  const f = restoreFixture(t, {
    cards,
    transfer: async (task) => ({ bytes: task.work_id === 9801 ? NOT_IMAGE : good }),
  });
  const scheduled = [];
  let mode = 'deferred';
  let deferred;
  const download = createDownloadUnitService({
    repo: f.repo,
    libraryRepo: f.library.repo,
    rootOf: () => f.libraryRoot,
    resolveCard: async () => (mode === 'deferred'
      ? { deferred: true }
      : mode === 'ready'
        ? { artistId: 1, artistName: '画师甲', sourcePid: '9802', url: 'https://i.pximg.net/img-original/img/2024/01/01/00/00/00/9802_p0.png' }
        : null),
    clock: Date.now,
    runEpoch: 1,
    wake: () => f.service.requestCard,
    deferred: {
      hold: (card) => deferred.hold(card),
      release: (card) => {
        if (deferred.release(card)) f.restore.pending.onTaskSettled();
      },
    },
  });
  deferred = createDeferredRequests({ repo: f.repo, schedule: (fn) => scheduled.push(fn), request: download.retryDeferred });
  const service = createRestoreService({
    missingCards: f.restore.missing.cards,
    requestCard: (card) => (card.workId === 9801 ? f.service.requestCard(card) : download.requestCard(card)),
    rotationAngleOf: () => 0,
    batchTracker: f.restore.pending,
  });
  const call = await serveRestore(t, { restore: { ...f.restore, service } });

  const res = await submit(call, cards);
  assert.equal(res.status, 200);
  const { items } = await res.json();
  assert.equal(items[1].reason, 'source_deferred');
  await until(() => f.repo.listTasks().some((x) => x.work_id === 9801 && x.status === 'aborted'));

  assert.deepEqual(await listPending(call), [], '来源等待期间不得提前暴露 9801');
  mode = 'ready';
  await scheduled.shift()();
  const task9802 = f.repo.listTasks().find((x) => x.work_id === 9802);
  assert.equal(task9802.status, 'pending');
  assert.deepEqual(await listPending(call), [], '恢复入队后仍不得提前暴露 9801');

  // 400 永久释放路径同样触发集中放行
  f.repo.abortForArtist(1, Date.now());
  await until(() => f.repo.getTask(task9802.id).status === 'aborted');
  f.restore.pending.onTaskSettled();
  assert.deepEqual((await listPending(call)).map((p) => p.workId), [9801]);
  assert.equal(f.published.some((d) => d.kind === 'restore-pending'), true);

  // 另测：等待成员直接 400 永久失败释放时（未入 download_task）自动触发集中放行
  const f2 = restoreFixture(t, { cards: [pngCard({ workId: 9901 }), pngCard({ workId: 9902 })], transfer: async () => ({ bytes: NOT_IMAGE }) });
  const sched2 = [];
  let mode2 = 'deferred';
  let def2;
  const dl2 = createDownloadUnitService({
    repo: f2.repo,
    libraryRepo: f2.library.repo,
    rootOf: () => f2.libraryRoot,
    resolveCard: async () => (mode2 === 'deferred' ? { deferred: true } : null),
    clock: Date.now,
    runEpoch: 1,
    deferred: {
      hold: (card) => def2.hold(card),
      release: (card) => {
        if (def2.release(card)) f2.restore.pending.onTaskSettled();
      },
    },
  });
  def2 = createDeferredRequests({ repo: f2.repo, schedule: (fn) => sched2.push(fn), request: dl2.retryDeferred });
  const svc2 = createRestoreService({
    missingCards: f2.restore.missing.cards,
    requestCard: (card) => (card.workId === 9901 ? f2.service.requestCard(card) : dl2.requestCard(card)),
    rotationAngleOf: () => 0,
    batchTracker: f2.restore.pending,
  });
  const call2 = await serveRestore(t, { restore: { ...f2.restore, service: svc2 } });
  await submit(call2, [pngCard({ workId: 9901 }), pngCard({ workId: 9902 })]);
  await until(() => f2.repo.listTasks().some((x) => x.work_id === 9901 && x.status === 'aborted'));
  assert.deepEqual(await listPending(call2), [], '等待中不提前暴露 9901');
  mode2 = 'gone';
  await sched2.shift()();
  assert.deepEqual(f2.repo.listDeferred(), [], '400 永久释放后移除等待行');
  assert.deepEqual((await listPending(call2)).map((p) => p.workId), [9901], 'deferred 400 释放后立即放行');
  assert.equal(f2.published.some((d) => d.kind === 'restore-pending'), true);
});
