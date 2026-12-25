// 588：缺失文件重下必须真实产生下载任务行，回执字段取自真实状态。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryServices, createLibraryRoutes } from '../../../src/server/library/routes.js';
import { createDownloadUnitService } from '../../../src/server/download/service.js';
import { createDownloadRepository } from '../../../src/server/download/repository.js';
import { createDeferredRequests } from '../../../src/server/download/deferred-request.js';
import { createRedownload } from '../../../src/server/download/redownload.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';

const REL = '画师甲/144510338 p0 画师甲.jpg';

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b06-588-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(libraryRoot);
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const identityRepo = createIdentityRepository(db);
  let service = null;
  const library = createLibraryServices({
    db,
    identityRepo,
    config: { libraryRoot },
    schedule: () => {},
    download: {
      redownload: (args) => service.redownload(args),
      abortForArtist: (artistId) => service.abortForArtist(artistId),
    },
  });
  const repo = createDownloadRepository(db);
  let deferred = null;
  service = createDownloadUnitService({
    repo,
    libraryRepo: library.repo,
    rootOf: () => library.pathConfig.root(),
    resolveCard: async (card) =>
      card.workId === 144510338
        ? {
          artistId: 1,
          artistName: '画师甲',
          sourcePid: '144510338',
          url: 'https://i.pximg.net/img-original/img/2024/01/01/00/00/00/144510338_p0.jpg',
        }
        : null,
    transfer: async () => ({ bytes: Buffer.from([1, 2, 3]) }),
    verifyOriginal: async () => {},
    schedule: () => {},
    clock: () => Date.now(),
    runEpoch: 1,
    deferred: {
      hold: (c) => deferred.hold(c),
      release: (c) => deferred.release(c),
    },
  });
  deferred = createDeferredRequests({ repo, schedule: () => {}, request: service.retryDeferred });
  service.redownload = createRedownload({
    cardsOf: () => [{ workId: 144510338, pageKey: 'p0', relPath: REL }],
    requestCard: service.requestCard,
  });
  library.repo.upsertFile({ artistId: 1, relPath: REL, present: 0, owned: 1 });
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { service, library, repo };
}

async function start(t, library) {
  const server = http.createServer(
    createHandler({ routes: createLibraryRoutes({ services: library }), staticRoot: null }),
  );
  const port = await listenFree(server);
  t.after(() => server.close());
  return `http://127.0.0.1:${port}`;
}

test('588 缺失文件重下真实落任务行，回执 taskId 取自该行', async (t) => {
  const f = fixture(t);
  const base = await start(t, f.library);
  assert.equal(f.repo.listTasks().length, 0, '调用前无下载任务');

  const res = await fetch(`${base}/api/library/redownload`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ relPath: REL }),
  });
  assert.equal(res.status, 200);
  const body = await res.json();

  const tasks = f.repo.listTasks();
  assert.equal(tasks.length, 1, '调用后真实新增一条下载任务');
  assert.equal(body.taskId, tasks[0].id, '回执 taskId 即任务行 id');
  assert.equal(tasks[0].work_id, 144510338);
  assert.equal(tasks[0].target_rel_path, REL);
  assert.equal(body.pending, tasks[0].status === 'pending');
  assert.equal(body.noConfirmation, true);
});

test('588 同一缺失文件重复请求沿用既有任务，不重复入队', async (t) => {
  const f = fixture(t);
  const base = await start(t, f.library);
  const post = () =>
    fetch(`${base}/api/library/redownload`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ relPath: REL }),
    }).then((r) => r.json());

  const first = await post();
  const second = await post();
  assert.equal(f.repo.listTasks().length, 1, '任务表仍只有一行');
  assert.equal(second.taskId, first.taskId);
  assert.equal(second.created, false);
  assert.equal(second.triggered, true);
});

test('588 非缺失文件仍 404，且不产生任务', async (t) => {
  const f = fixture(t);
  f.library.repo.upsertFile({ artistId: 1, relPath: '画师甲/1 p0 画师甲.jpg', present: 1, owned: 1 });
  const base = await start(t, f.library);
  const res = await fetch(`${base}/api/library/redownload`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ relPath: '画师甲/1 p0 画师甲.jpg' }),
  });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, 'file_not_missing');
  assert.equal(f.repo.listTasks().length, 0);
});

test('588 已存在文件显式 force 经生产适配器建新任务，不改变原文件', async (t) => {
  const f = fixture(t);
  const original = Buffer.from('original-588-force');
  const originalPath = path.join(f.library.pathConfig.root(), REL);
  fs.mkdirSync(path.dirname(originalPath), { recursive: true });
  fs.writeFileSync(originalPath, original);
  const base = await start(t, f.library);
  const res = await fetch(`${base}/api/library/redownload`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ relPath: REL, force: true }),
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.created, true);
  assert.equal(typeof body.taskId, 'number');
  const tasks = f.repo.listTasks();
  assert.equal(tasks.length, 1);
  assert.notEqual(tasks[0].target_rel_path, REL);
  assert.deepEqual(fs.readFileSync(originalPath), original);
});
