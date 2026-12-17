// R1–R7 回归守卫：流式与缓冲统一字节进度、.rot 原子提交与 staged.discard 清理、P>Y>D 全排序、
// deferred 503 持久保留重试与面板可见性、共享下载菜单与 RotateIcon、download-actions 职责拆分。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createProgressBoard } from '../../../src/server/download/progress.js';
import { buildPanel } from '../../../src/server/download/panel.js';
import { writeOriginal } from '../../../src/server/download/writer.js';
import { readRotationAngle } from '../../../src/server/library/rotations.js';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';
import { createDeferredRequests } from '../../../src/server/download/deferred-request.js';
import { createRunner } from '../../../src/server/download/runner.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createDownloadUnitService } from '../../../src/server/download/service.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';
import { createLibraryRoutes } from '../../../src/server/library/routes.js';
import { createDownloadStateSync } from '../../../src/web/waterfall/download-states-api.js';
import { DOWNLOAD_TIERS } from '../../../src/shared/download-tiers.js';
import { downloadFixture, tick } from './_fixture.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('R2 progressBoard 统一记录字节进度并由 buildPanel 出料', () => {
  let now = 1000;
  const events = [];
  const board = createProgressBoard({ clock: () => now, notify: (e) => events.push(e), minIntervalMs: 500 });
  board.report(1, 1024, 4096);
  assert.equal(events.length, 1);
  const panel = buildPanel({
    tasks: [{ id: 1, work_id: 9, page_index: 0, status: 'running', attempts: 0, lossy: 0, target_rel_path: 'a/9.jpg', run_epoch: 1 }],
    runEpoch: 1,
    progressOf: board.of,
  });
  assert.equal(panel.running[0].receivedBytes, 1024);
  assert.equal(panel.running[0].totalBytes, 4096);
  board.clear(1);
  assert.equal(board.of(1), null);
});

test('R3 writer 边车与原图原子提交；runner commit 失败调用 staged.discard()', async (t) => {
  const f = downloadFixture(t);
  const bytes = Buffer.from([1, 2, 3]);
  const out = path.join(f.libraryRoot, 'a.jpg');
  writeOriginal({ root: f.libraryRoot, relPath: 'a.jpg', bytes, angle: 90 });
  assert.equal(readRotationAngle(out), 90);
  writeOriginal({ root: f.libraryRoot, relPath: 'a.jpg', bytes, angle: 0 });
  assert.equal(readRotationAngle(out), 0);
  assert.equal(fs.existsSync(`${out}.rot`), false);

  let discarded = 0;
  const runner = createRunner({
    repo: f.repo,
    transfer: async () => ({
      staged: {
        commit: () => { throw new Error('commit_failed'); },
        discard: async () => { discarded += 1; },
      },
    }),
    write: () => {},
    schedule: () => {},
    clock: () => 1,
    runEpoch: 1,
  });
  runner.start();
  f.repo.createTask({
    artistId: 1,
    workId: 50,
    pageIndex: 0,
    url: 'https://yande.re/original/50.jpg',
    ext: 'jpg',
    targetRelPath: '画师甲/yande.re 50.jpg',
    runEpoch: 1,
    now: 1,
  });
  runner.wake();
  await tick();
  await tick();
  assert.equal(discarded, 1, 'staged commit 失败必须调用 discard 清理临时文件');
});

test('R5 DownloadTierMenu 与 RotateIcon 由封面和详情共用', () => {
  assert.deepEqual(DOWNLOAD_TIERS, [2, 3, 4, 5]);
  const menu = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/DownloadTierMenu.vue'), 'utf8');
  assert.match(menu, /placement === 'up' \? \[\.\.\.DOWNLOAD_TIERS\]\.reverse\(\) : DOWNLOAD_TIERS/);
  const toolbar = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/PreviewToolbar.vue'), 'utf8');
  assert.match(toolbar, /<RotateIcon/);
});

test('R7 deferred 遇 503 持久保留且在面板可见，全序降级严格按 P>Y>D', async (t) => {
  const calls = [];
  const resolveCard = createCardResolver({
    cardOf: () => ({
      artistId: 1,
      sources: [
        { source: 'P', sourcePid: '1', status: 'available' },
        { source: 'D', sourcePid: '2', status: 'available' },
        { source: 'Y', sourcePid: '3', status: 'available' },
      ],
    }),
    priority: { pick: (_dim, has) => ['P', 'Y', 'D'].find(has) ?? null },
    clients: (src) => ({
      fetchIllustPages: async () => { calls.push(src); return { ok: false, outcome: 'source_confirmed_deleted' }; },
      fetchPosts: async () => { calls.push(src); return { ok: true, works: [{ fileUrl: `https://yande.re/original/${src}.jpg` }] }; },
    }),
    session: () => ({ cookies: 'ok' }),
    artistNameOf: () => '画师甲',
  });
  const chosen = await resolveCard({ workId: 1, pageKey: 'p0' });
  assert.deepEqual(calls, ['P', 'Y']);
  assert.equal(chosen.sourcePid, '3');

  const f = downloadFixture(t);
  const timers = [];
  const deferred = createDeferredRequests({
    repo: f.repo,
    schedule: (fn) => timers.push(fn),
    request: async () => { throw Object.assign(new Error('503'), { status: 503 }); },
  });
  deferred.hold({ workId: 10, pageKey: 'p0', tier: 2, angle: 0 });
  const panel = buildPanel({ tasks: [], deferred: f.repo.listDeferred(), runEpoch: 1 });
  assert.equal(panel.running.length, 1);
  assert.equal(panel.running[0].status, 'waiting');
  await timers.shift()();
  assert.ok(f.repo.getDeferred({ workId: 10, pageKey: 'p0' }), '503 后持久行必须保留');
  assert.equal(timers.length, 1, '503 后必须重挂重试');
});

test('R1 同版本在途下载状态请求防乱序：迟到旧响应不覆回未下载', async (t) => {
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });
  const pending = [];
  globalThis.fetch = async () => new Promise((resolve) => pending.push(resolve));

  let items = [{ artistId: 1, workId: 90, pageKey: null, downloadState: 'not_downloaded' }];
  const sync = createDownloadStateSync();
  const run = () => sync({
    getItems: () => items,
    getVersion: () => 1,
    isDestroyed: () => false,
    applyItems: (next) => { items = next; },
  });

  const first = run();
  const second = run();
  assert.equal(pending.length, 2);
  pending[1](Response.json({ states: [{ artistId: 1, workId: 90, pageKey: null, downloadState: 'downloaded' }] }));
  await second;
  assert.equal(items[0].downloadState, 'downloaded');

  pending[0](Response.json({ states: [{ artistId: 1, workId: 90, pageKey: null, downloadState: 'not_downloaded' }] }));
  await first;
  assert.equal(items[0].downloadState, 'downloaded', '同版本迟到旧响应不得覆盖新状态');
});

test('R2 缓冲下载非 2xx 错误正文不计入进度', async (t) => {
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });
  const progress = [];
  globalThis.fetch = async (url) => {
    const res = new Response('<html>503</html>', { status: 503, headers: { 'content-length': '16', 'content-type': 'text/html' } });
    Object.defineProperty(res, 'url', { value: url });
    return res;
  };
  const transfer = createHttpTransfer({
    get: (url, options) => httpGet(url, { ...options, egress: { kind: 'direct' } }),
    onProgress: (id, bytes, total) => progress.push({ id, bytes, total }),
  });
  await assert.rejects(transfer({ id: 7, url: 'https://download.invalid/original/7.jpg', stream: 0 }), /download_http_503/);
  assert.deepEqual(progress, [], '503 错误正文不得触发字节进度回调');
});

test('R3 部分写入边车失败清临时文件；discard 抛错不阻断失败转态与重试', async (t) => {
  const f = downloadFixture(t);
  const realWrite = fs.writeFileSync;
  fs.writeFileSync = (dest, data, ...args) => {
    if (String(dest).includes('.rot.part-')) {
      realWrite(dest, String(data).slice(0, 1), ...args);
      throw Object.assign(new Error('disk full'), { code: 'ENOSPC' });
    }
    return realWrite(dest, data, ...args);
  };
  try {
    assert.throws(
      () => writeOriginal({ root: f.libraryRoot, relPath: 'part.jpg', bytes: Buffer.from([1, 2]), angle: 90 }),
      { code: 'ENOSPC' },
    );
  } finally {
    fs.writeFileSync = realWrite;
  }
  const leftovers = fs.readdirSync(f.libraryRoot).filter((name) => name.includes('.part-'));
  assert.deepEqual(leftovers, [], '部分写入边车抛错后不得残留任何 .part- 文件');

  const timers = [];
  const runner = createRunner({
    repo: f.repo,
    transfer: async () => ({
      staged: {
        commit: () => { throw Object.assign(new Error('rename failed'), { code: 'EACCES' }); },
        discard: async () => { throw Object.assign(new Error('busy'), { code: 'EPERM' }); },
      },
    }),
    write: () => {},
    schedule: (fn) => timers.push(fn),
    clock: () => 2,
    runEpoch: 1,
  });
  runner.start();
  const task = f.repo.createTask({
    artistId: 1,
    workId: 51,
    pageIndex: 0,
    url: 'https://yande.re/original/51.jpg',
    ext: 'jpg',
    targetRelPath: '画师甲/yande.re 51.jpg',
    runEpoch: 1,
    now: 2,
  });
  runner.wake();
  await tick();
  await tick();
  assert.equal(f.repo.getTask(task.id).status, 'failed', 'discard 抛错仍必须记失败');
  assert.equal(timers.length, 1, 'discard 抛错仍必须排入重试');
});

test('R7 旧重试回填不得覆盖更新的用户点击档位与角度', async (t) => {
  const f = downloadFixture(t);
  const timers = [];
  let call = 0;
  let releaseOld = null;
  let deferred = null;
  const service = createDownloadUnitService({
    repo: f.repo,
    libraryRepo: f.libraryRepo,
    rootOf: () => f.libraryRoot,
    clock: () => 1,
    runEpoch: 1,
    resolveCard: async (c) => {
      call += 1;
      if (call === 2) return new Promise((resolve) => { releaseOld = () => resolve({ deferred: true }); });
      return call === 4
        ? { artistId: 1, artistName: '画师甲', sourcePid: String(c.workId), url: `https://yande.re/original/${c.workId}.jpg` }
        : { deferred: true };
    },
    deferred: { hold: (c) => deferred.hold(c), release: (c) => deferred.release(c) },
  });
  deferred = createDeferredRequests({ repo: f.repo, schedule: (fn) => timers.push(fn), request: service.requestCard });

  const old = { workId: 33, pageKey: null, tier: 2, angle: 90 };
  const newer = { workId: 33, pageKey: null, tier: 4, angle: 180 };
  assert.equal((await service.requestCard(old)).reason, 'source_deferred');
  const pending = timers.shift()();
  assert.equal((await service.requestCard(newer)).reason, 'source_deferred');
  assert.deepEqual(f.repo.getDeferred(old), { ...newer, force: false });

  releaseOld();
  await pending;
  assert.deepEqual(f.repo.getDeferred(old), { ...newer, force: false }, '旧重试回填不得覆盖新档位与角度');

  await timers.shift()();
  const task = f.repo.listTasks()[0];
  assert.equal(task.target_rel_path, '画师甲/4/yande.re 33 画师甲.jpg');
  assert.equal(task.angle, 180);
});

test('R4/R9 通用下载消费 accepted；库重下走真实暂缓/404 无死分支；download-states-api 仅导出同步工厂', async (t) => {
  const f = downloadFixture(t, { resolveCard: async () => ({ deferred: true }) });
  const dlReq = createDownloadRoutes({ service: f.service }).find((r) => r.path === '/api/download/request');
  assert.deepEqual(await dlReq.handler({ body: { workId: 1, pageKey: null } }), {
    accepted: true,
    created: false,
    reason: 'source_deferred',
  });
  await assert.rejects(() => dlReq.handler({ body: { items: [] } }), { status: 400, message: 'batch_not_supported' });

  const libRedownload = createLibraryRoutes({
    services: {
      repo: { listAllFiles: () => [{ artist_id: 1, rel_path: 'a/1.jpg', present: 0 }, { artist_id: 1, rel_path: 'a/missing.jpg', present: 0 }] },
      pathConfig: {},
      scanner: {},
      presence: {},
      download: {
        redownload: async ({ relPath }) => (relPath === 'a/1.jpg'
          ? f.service.requestCard({ workId: 1, pageKey: null })
          : null),
      },
    },
  }).find((r) => r.path === '/api/library/redownload');
  const ok = await libRedownload.handler({ body: { relPath: 'a/1.jpg' } });
  assert.equal(ok.deferred, true);
  assert.equal(ok.triggered, false);
  await assert.rejects(() => libRedownload.handler({ body: { relPath: 'a/missing.jpg' } }), {
    status: 404,
    message: 'redownload_source_unavailable',
  });

  const apiExports = Object.keys(await import('../../../src/web/waterfall/download-states-api.js'));
  assert.deepEqual(apiExports, ['createDownloadStateSync']);
});

test('R1 较新状态查询 503 失败不作废在途 200 成功角标状态', async (t) => {
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });
  let releaseFirst = null;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    if (calls === 2) return new Response('gateway error', { status: 503 });
    return new Promise((resolve) => {
      releaseFirst = () => resolve(Response.json({
        states: [{ artistId: 1, workId: 91, pageKey: null, downloadState: 'downloaded' }],
      }));
    });
  };

  let items = [{ artistId: 1, workId: 91, pageKey: null, downloadState: 'deleted' }];
  const sync = createDownloadStateSync();
  const run = () => sync({
    getItems: () => items,
    getVersion: () => 1,
    isDestroyed: () => false,
    applyItems: (next) => { items = next; },
  });

  const p1 = run();
  await run();
  releaseFirst();
  await p1;
  assert.equal(items[0].downloadState, 'downloaded');
});

test('R3 缓冲原图部分写入遇 ENOSPC 立即清理 .jpg.part- 且不残留', (t) => {
  const f = downloadFixture(t);
  const realWrite = fs.writeFileSync;
  fs.writeFileSync = (dest, data, ...args) => {
    if (String(dest).includes('buf-part.jpg.part-')) {
      realWrite(dest, Buffer.from(data).subarray(0, 2), ...args);
      throw Object.assign(new Error('disk full'), { code: 'ENOSPC' });
    }
    return realWrite(dest, data, ...args);
  };
  try {
    assert.throws(
      () => writeOriginal({ root: f.libraryRoot, relPath: 'buf-part.jpg', bytes: Buffer.from([1, 2, 3, 4]), angle: 90 }),
      { code: 'ENOSPC' },
    );
  } finally {
    fs.writeFileSync = realWrite;
  }
  assert.deepEqual(fs.readdirSync(f.libraryRoot).filter((n) => n.includes('.part-')), []);
});

test('R7 迟到首次点击与重建等待行后的旧 400 重试均不覆盖或删除新意图', async (t) => {
  const f = downloadFixture(t);
  const timers = [];
  let tries = 0;
  let resumeOld = null;
  let deferred = null;
  const service = createDownloadUnitService({
    repo: f.repo,
    libraryRepo: f.libraryRepo,
    rootOf: () => f.libraryRoot,
    clock: () => 1,
    runEpoch: 1,
    resolveCard: async (c) => {
      tries += 1;
      if (tries === 1) return new Promise((resolve) => { resumeOld = resolve; });
      if (tries === 2) return { deferred: true };
      return { artistId: 1, artistName: '画师甲', sourcePid: String(c.workId), url: `https://yande.re/original/${c.workId}.jpg` };
    },
    deferred: { hold: (c) => deferred.hold(c), release: (c) => deferred.release(c) },
  });
  deferred = createDeferredRequests({ repo: f.repo, schedule: (fn) => timers.push(fn), request: service.requestCard });
  const old = { workId: 224, pageKey: null, tier: 2, angle: 90 };
  const newer = { workId: 224, pageKey: null, tier: 4, angle: 180 };
  const pOld = service.requestCard(old);
  assert.equal((await service.requestCard(newer)).reason, 'source_deferred');
  resumeOld({ deferred: true });
  assert.equal((await pOld).reason, 'source_deferred');
  await timers.shift()();
  const task = f.repo.listTasks()[0];
  assert.equal(task.target_rel_path, '画师甲/4/yande.re 224 画师甲.jpg');
  assert.equal(task.angle, 180);

  // 行释放再重建时 revision 单调递增，旧 400 重试不得误删新等待行
  const timers2 = [];
  let c2 = 0;
  let rejectRetry = null;
  let d2 = null;
  const s2 = createDownloadUnitService({
    repo: f.repo,
    libraryRepo: f.libraryRepo,
    rootOf: () => f.libraryRoot,
    clock: () => 1,
    runEpoch: 1,
    resolveCard: async () => {
      c2 += 1;
      if (c2 === 2) return new Promise((_, reject) => { rejectRetry = reject; });
      if (c2 === 3) return null;
      return { deferred: true };
    },
    deferred: { hold: (c) => d2.hold(c), release: (c) => d2.release(c) },
  });
  d2 = createDeferredRequests({ repo: f.repo, schedule: (fn) => timers2.push(fn), request: s2.retryDeferred });
  const k = { workId: 223, pageKey: 'p0', tier: 2, angle: 90 };
  const kNew = { workId: 223, pageKey: 'p0', tier: 4, angle: 180 };
  await s2.requestCard(k);
  const rev1 = f.repo.getDeferredRevision(k);
  const inFlight = timers2.shift()();
  await assert.rejects(s2.requestCard(k), { status: 400, message: 'card_source_unavailable' });
  await s2.requestCard(kNew);
  const rev2 = f.repo.getDeferredRevision(kNew);
  assert.ok(rev2 > rev1, '删除再重建后 revision 不得复位');
  rejectRetry(Object.assign(new Error('card_source_unavailable'), { status: 400 }));
  await inFlight;
  await timers2.shift()();
  assert.deepEqual(f.repo.getDeferred(kNew), { ...kNew, force: false });
});

test('R7 后台等待自动重试不得凭定时器触发时间抢占在途的新用户点击', async (t) => {
  const f = downloadFixture(t);
  const timers = [];
  let calls = 0;
  let entered = null;
  let releaseClick = null;
  const clickEntered = new Promise((resolve) => { entered = resolve; });
  const holdClick = new Promise((resolve) => { releaseClick = resolve; });
  let deferred = null;
  const service = createDownloadUnitService({
    repo: f.repo,
    libraryRepo: f.libraryRepo,
    rootOf: () => f.libraryRoot,
    clock: () => 1,
    runEpoch: 1,
    resolveCard: async (c) => {
      calls += 1;
      if (calls === 1) return { deferred: true };
      if (calls === 2) {
        entered();
        return holdClick;
      }
      return { artistId: 1, artistName: '画师甲', sourcePid: String(c.workId), url: `https://yande.re/original/${c.workId}.jpg` };
    },
    deferred: { hold: (c) => deferred.hold(c), release: (c) => deferred.release(c) },
  });
  deferred = createDeferredRequests({ repo: f.repo, schedule: (fn) => timers.push(fn), request: service.retryDeferred });

  const first = { workId: 225, pageKey: null, tier: 2, angle: 90 };
  const latest = { workId: 225, pageKey: null, tier: 4, angle: 180 };
  assert.equal((await service.requestCard(first)).reason, 'source_deferred');
  assert.equal(timers.length, 1);

  const clickPromise = service.requestCard(latest);
  await clickEntered;
  await timers.shift()();
  releaseClick({ artistId: 1, artistName: '画师甲', sourcePid: '225', url: 'https://yande.re/original/225.jpg' });
  const reply = await clickPromise;
  assert.equal(reply.created, true);
  assert.equal(f.repo.getDeferred(first), null);
  const tasks = f.repo.listTasks();
  assert.equal(tasks.length, 1);
  assert.equal(tasks[0].target_rel_path, '画师甲/4/yande.re 225 画师甲.jpg');
  assert.equal(tasks[0].angle, 180);
});
