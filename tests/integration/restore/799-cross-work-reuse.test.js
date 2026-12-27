// 799：跨作品等键复用、重叠批次与来源等待恢复后跨作品复用的批次拦截验证。
import crypto from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDownloadUnitService } from '../../../src/server/download/service.js';
import { createDeferredRequests } from '../../../src/server/download/deferred-request.js';
import { createRestoreService } from '../../../src/server/restore/service.js';
import { createDownloadWiring } from '../../../src/server/wiring/download-domain.js';
import { restoreFixture, serveRestore, pngCard, until, goodImage, NOT_IMAGE } from './_fixture.js';

const submit = (call, cards) =>
  call('POST', '/api/restore/download', { items: cards.map(({ workId, pageKey }) => ({ workId, pageKey })) });
const listPending = async (call) => (await (await call('GET', '/api/restore/pending')).json()).items;

test('799 跨作品等键复用（task_exists）按真实 task_id 拦截待确认项，直至被复用任务完成才集中暴露', async (t) => {
  let finish;
  const gate = new Promise((resolve) => { finish = resolve; });
  const good = await goodImage();
  const contentKey = crypto.createHash('md5').update(good).digest('hex');
  const cards = [pngCard({ workId: 9711 }), pngCard({ workId: 9712 })];
  const f = restoreFixture(t, {
    cards,
    transfer: async (task) => ({ bytes: task.work_id === 9711 ? NOT_IMAGE : await gate }),
  });
  const keyed = createDownloadUnitService({
    repo: f.repo,
    libraryRepo: f.library.repo,
    rootOf: () => f.libraryRoot,
    resolveCard: async (card) => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: String(card.workId),
      contentKey,
      url: `https://i.pximg.net/img-original/img/2024/01/01/00/00/00/${card.workId}_p0.png`,
    }),
    clock: Date.now,
    runEpoch: 1,
    deferred: { release() {} },
  });
  const service = createRestoreService({
    missingCards: f.restore.missing.cards,
    requestCard: (card) => (card.workId === 9711 ? f.service.requestCard(card) : keyed.requestCard(card)),
    rotationAngleOf: () => 0,
    batchTracker: f.restore.pending,
  });
  const call = await serveRestore(t, { restore: { ...f.restore, service } });
  try {
    const existing = await keyed.requestCard({ workId: 9713, pageKey: 'p0' });
    const [r1, r2] = (await (await submit(call, cards)).json()).items;
    assert.equal(r1.created, true);
    assert.equal(r2.reason, 'task_exists');
    assert.equal(r2.taskId, existing.task.id);

    await until(() => f.repo.listTasks().some((x) => x.work_id === 9711 && x.status === 'aborted'));
    assert.deepEqual(await listPending(call), [], '跨作品复用任务 9713 未结算前不得提前暴露 9711');
  } finally {
    finish(good);
  }
  await until(() => f.repo.listTasks().some((x) => x.work_id === 9713 && x.status === 'completed'));
  assert.deepEqual((await listPending(call)).map((p) => p.workId), [9711]);
});

test('799 重叠批次提交：任一关联批次仍在途时不得提前暴露，待全部关联批次结算后才集中展示', async (t) => {
  let finishBad;
  let finishOld;
  const badGate = new Promise((resolve) => { finishBad = resolve; });
  const olderGate = new Promise((resolve) => { finishOld = resolve; });
  const good = await goodImage();
  const cards = [pngCard({ workId: 9721 }), pngCard({ workId: 9722 }), pngCard({ workId: 9723 })];
  const f = restoreFixture(t, {
    cards,
    transfer: async (task) => ({
      bytes: task.work_id === 9721 ? await badGate : task.work_id === 9722 ? await olderGate : good,
    }),
  });
  const call = await serveRestore(t, f);
  try {
    await submit(call, [cards[0], cards[1]]);
    await submit(call, [cards[0], cards[2]]);
    finishBad(NOT_IMAGE);
    await until(() => f.repo.listTasks().some((x) => x.work_id === 9721 && x.status === 'aborted'));
    await until(() => f.repo.listTasks().some((x) => x.work_id === 9723 && x.status === 'completed'));

    assert.deepEqual(await listPending(call), [], '第二批虽已结算但第一批仍有 9722 在途，不得提前暴露 9721');
    assert.equal(f.published.some((d) => d.kind === 'restore-pending'), false);
  } finally {
    finishBad(NOT_IMAGE);
    finishOld(good);
  }
  await until(() => f.repo.listTasks().some((x) => x.work_id === 9722 && x.status === 'completed'));
  assert.deepEqual((await listPending(call)).map((p) => p.workId), [9721]);
  assert.equal(f.published.some((d) => d.kind === 'restore-pending'), true);
});

test('799 来源等待恢复后命中跨作品复用（task_exists）：回写真实 task_id 继续拦截，待复用任务完成才集中暴露', async (t) => {
  let finish;
  const gate = new Promise((resolve) => { finish = resolve; });
  const good = await goodImage();
  const contentKey = crypto.createHash('md5').update(good).digest('hex');
  const cards = [pngCard({ workId: 9811 }), pngCard({ workId: 9812 })];
  const f = restoreFixture(t, {
    cards,
    transfer: async (task) => ({ bytes: task.work_id === 9811 ? NOT_IMAGE : await gate }),
  });
  const scheduled = [];
  let sourceReady = false;
  let deferred;
  let retried;
  const keyed = createDownloadUnitService({
    repo: f.repo,
    libraryRepo: f.library.repo,
    rootOf: () => f.libraryRoot,
    resolveCard: async (card) => {
      if (card.workId === 9812 && !sourceReady) return { deferred: true };
      return {
        artistId: 1,
        artistName: '画师甲',
        sourcePid: String(card.workId),
        contentKey,
        url: `https://i.pximg.net/img-original/img/2024/01/01/00/00/00/${card.workId}_p0.png`,
      };
    },
    clock: Date.now,
    runEpoch: 1,
    onDeferredAdmitted: (member) => f.restore.pending.bindMemberTask(member),
    deferred: {
      hold: (card) => deferred.hold(card),
      release: (card) => {
        if (deferred.release(card)) f.restore.pending.onTaskSettled();
      },
    },
  });
  deferred = createDeferredRequests({
    repo: f.repo,
    schedule: (fn) => scheduled.push(fn),
    request: async (card) => (retried = await keyed.retryDeferred(card)),
  });
  const service = createRestoreService({
    missingCards: f.restore.missing.cards,
    requestCard: (card) => (card.workId === 9811 ? f.service.requestCard(card) : keyed.requestCard(card)),
    rotationAngleOf: () => 0,
    batchTracker: f.restore.pending,
  });
  const call = await serveRestore(t, { restore: { ...f.restore, service } });
  try {
    const first = await keyed.requestCard({ workId: 9813, pageKey: 'p0' });
    assert.equal(first.created, true);
    const receipt = (await (await submit(call, cards)).json()).items[1];
    assert.equal(receipt.reason, 'source_deferred');
    await until(() => f.repo.listTasks().some((x) => x.work_id === 9811 && x.status === 'aborted'));
    assert.deepEqual(await listPending(call), []);
    assert.equal(f.published.some((d) => d.kind === 'restore-pending'), false);

    sourceReady = true;
    await scheduled.shift()();
    assert.equal(retried.reason, 'task_exists');
    assert.equal(retried.task.id, first.task.id);
    assert.deepEqual(f.repo.listDeferred(), []);
    const bound = f.db.prepare('SELECT task_id FROM restore_batch_member WHERE work_id = 9812').get();
    assert.equal(bound.task_id, first.task.id);
    assert.ok(f.db.prepare('SELECT count(*) AS n FROM restore_batch_member').get().n > 0);
    assert.deepEqual(await listPending(call), [], '复用 9813 未完成前不得提前暴露 9811');
    assert.equal(f.published.some((d) => d.kind === 'restore-pending'), false);
  } finally {
    finish(good);
  }
  await until(() => f.repo.listTasks().some((x) => x.work_id === 9813 && x.status === 'completed'));
  assert.deepEqual((await listPending(call)).map((p) => p.workId), [9811]);
  assert.equal(f.published.filter((d) => d.kind === 'restore-pending').length, 1);

  // 真实组合根闭环验证（wiring/download-domain -> download/domain -> download/service -> pending.bindMemberTask）
  const distinctKey = crypto.createHash('md5').update(await goodImage(1900, 900)).digest('hex');
  const yCards = [
    {
      workId: 9821, pageKey: null, artistId: 1,
      sources: [{ source: 'Y', sourcePid: '9821', originUrl: 'https://yande.re/post/show/9821', status: 'ok', postedAt: 1 }],
      relPath: null, owned: null, present: null, downloadState: 'not_downloaded',
    },
    {
      workId: 9822, pageKey: null, artistId: 1,
      sources: [{ source: 'Y', sourcePid: '9822', originUrl: 'https://yande.re/post/show/9822', status: 'ok', postedAt: 1 }],
      relPath: null, owned: null, present: null, downloadState: 'not_downloaded',
    },
  ];
  let yReady = false;
  const wiring = createDownloadWiring({
    db: f.db,
    dataDir: f.dir,
    library: f.library,
    identityRepo: { listArtists: () => [{ id: 1 }], currentSourceNames: () => ({}), currentName: () => '画师甲' },
    waterfallOf: () => ({ cardsOf: () => yCards }),
    clients: () => ({
      fetchPosts: async ({ tags }) => {
        const pid = tags.replace('id:', '');
        if (pid === '9822' && !yReady) return { ok: false, outcome: 'rate_limited' };
        return { ok: true, works: [{ fileUrl: `https://files.yande.re/image/${distinctKey}/${pid}.png`, contentKey: distinctKey }] };
      },
    }),
    clock: Date.now,
    concurrency: 1,
  });
  const shared = await wiring.requestCard({ workId: 9821, pageKey: null });
  const batchId = wiring.restore.pending.beginBatch([{ workId: 9822, pageKey: null }]);
  f.repo.holdDeferred({ workId: 9822, pageKey: null, tier: null, angle: 0 });
  wiring.restore.pending.addBatchMember(batchId, { workId: 9822, pageKey: null, taskId: null });
  wiring.restore.pending.endBatch(batchId);
  yReady = true;
  const recovered = await wiring.requestCard({ workId: 9822, pageKey: null });
  assert.equal(recovered.reason, 'task_exists');
  assert.equal(recovered.task.id, shared.task.id);
  const wiredBound = f.db.prepare('SELECT task_id FROM restore_batch_member WHERE work_id = 9822').get();
  assert.equal(wiredBound.task_id, shared.task.id);
});
