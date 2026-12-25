// 708/717/738：HTTP 请求面接受前端卡片载荷 {workId,pageKey,tier,angle}，
// 服务端自行解析 url／ext／targetRelPath；命名以平台身份（sourcePid）为准。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createDownloadUnitService } from '../../../src/server/download/service.js';
import { createDownloadRepository } from '../../../src/server/download/repository.js';
import { createDeferredRequests } from '../../../src/server/download/deferred-request.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b06-card-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(libraryRoot);
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const libraryRepo = createLibraryRepository(db);
  const calls = [];
  const resolveCard = async (card) => {
    calls.push(card);
    if (card.workId === 144510338) {
      return {
        artistId: 1,
        artistName: '画师甲',
        sourcePid: '900',
        url: 'https://yande.re/original/900.jpg',
      };
    }
    if (card.workId === 222) {
      return {
        artistId: 1,
        artistName: '画师甲',
        sourcePid: '555',
        url: 'https://i.pximg.net/img-original/img/2024/01/01/00/00/00/555_p2.png',
      };
    }
    return null;
  };
  const repo = createDownloadRepository(db);
  let deferred = null;
  const service = createDownloadUnitService({
    repo,
    libraryRepo,
    rootOf: () => libraryRoot,
    resolveCard,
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
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { service, repo, calls };
}

async function start(t, service) {
  const server = http.createServer(
    createHandler({ routes: createDownloadRoutes({ service }), staticRoot: null }),
  );
  const port = await listenFree(server);
  t.after(() => server.close());
  return `http://127.0.0.1:${port}`;
}

const post = (base, body) =>
  fetch(`${base}/api/download/request`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

test('708 卡片载荷直建任务，Y 站命名取 sourcePid 而非内部 workId', async (t) => {
  const f = fixture(t);
  const base = await start(t, f.service);
  const res = await post(base, { workId: 144510338, pageKey: 'p0', tier: 'hd', angle: 0 });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.created, true);
  assert.equal(body.task.work_id, 144510338);
  assert.equal(body.task.page_index, 0);
  assert.equal(body.task.target_rel_path, '画师甲/yande.re 900 画师甲.jpg');
  assert.notEqual(body.task.target_rel_path.startsWith('144510338 '), true);
  assert.deepEqual(f.calls[0], { workId: 144510338, pageKey: 'p0', tier: 'hd', angle: 0 });
});

test('708 卡片载荷按 pageKey 定页，P 站扩展名与目标路径一致', async (t) => {
  const f = fixture(t);
  const base = await start(t, f.service);
  const res = await post(base, { workId: 222, pageKey: 'p2', tier: 'sd', angle: 90 });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.created, true);
  assert.equal(body.task.page_index, 2);
  assert.equal(body.task.ext, 'png');
  assert.equal(body.task.target_rel_path, '画师甲/555 p2 画师甲.png');
});

test('708 解析不到来源时如实 400，不落任务', async (t) => {
  const f = fixture(t);
  const base = await start(t, f.service);
  const res = await post(base, { workId: 999, pageKey: null, tier: 'hd', angle: 0 });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, 'card_source_unavailable');
  assert.equal(f.repo.listTasks().length, 0);
});

test('708 HTTP 直接提交已解析单位不得绕过服务端查卡', async (t) => {
  const f = fixture(t);
  const base = await start(t, f.service);
  const res = await post(base, {
    workId: 123456,
    pageKey: 'p0',
    url: 'https://yande.re/original/123456.jpg',
    ext: 'jpg',
    targetRelPath: '画师甲/yande.re 123456.jpg',
  });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, 'card_source_unavailable');
  assert.equal(f.repo.listTasks().length, 0, '请求体自带 url 不产生任务');
  assert.deepEqual(f.calls, [{ workId: 123456, pageKey: 'p0', url: 'https://yande.re/original/123456.jpg', ext: 'jpg', targetRelPath: '画师甲/yande.re 123456.jpg' }]);
});
