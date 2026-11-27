// 726/728：站点出料的内容键经正式卡片入口进入任务准入；同内容共享、
// 队列去重成立，选定不同版本不得借用原版摘要。
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createDownloadRepository } from '../../../src/server/download/repository.js';
import { createDownloadUnitService } from '../../../src/server/download/service.js';
import { createDeferredRequests } from '../../../src/server/download/deferred-request.js';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { listenFree } from '../_listen.js';

const PIDS = { 9002: '9002', 9003: '9002', 9004: '9004' };
const md5 = (text) => crypto.createHash('md5').update(text).digest('hex');

function postOf(id) {
  const size = id === '9004' ? 40000000 : 1000;
  return {
    id: Number(id),
    md5: md5(`content-${id}`),
    file_url: `https://yande.re/original/${id}.png`,
    file_size: size,
    width: 2000,
    height: 1000,
    jpeg_url: id === '9004' ? 'https://yande.re/original/9004.jpg' : null,
    jpeg_file_size: id === '9004' ? 10000000 : null,
    jpeg_width: id === '9004' ? 2000 : null,
    jpeg_height: id === '9004' ? 1000 : null,
  };
}

async function fixture(t, { local = null } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b06-726-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(path.join(libraryRoot, '画师甲'), { recursive: true });
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const libraryRepo = createLibraryRepository(db);
  if (local) {
    fs.writeFileSync(path.join(libraryRoot, local.relPath), local.bytes);
    libraryRepo.upsertFile({
      artistId: 1,
      relPath: local.relPath,
      present: 1,
      owned: 1,
      contentKey: local.contentKey,
    });
  }

  const server = http.createServer((req, res) => {
    const tags = new URL(req.url, 'http://local').searchParams.get('tags') ?? '';
    const id = tags.replace('id:', '');
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify([postOf(id)]));
  });
  const port = await listenFree(server);
  const client = createMoebooruClient({ origin: `http://127.0.0.1:${port}` });
  const repo = createDownloadRepository(db);
  let deferred = null;
  const service = createDownloadUnitService({
    repo,
    libraryRepo,
    rootOf: () => libraryRoot,
    resolveCard: createCardResolver({
      cardOf: (workId, pageKey) =>
        PIDS[workId] && pageKey == null
          ? {
            workId,
            pageKey: null,
            artistId: 1,
            sources: [{ source: 'Y', sourcePid: PIDS[workId], status: 'ok' }],
          }
          : null,
      priority: { pick: () => 'Y' },
      clients: () => client,
      session: () => null,
      artistNameOf: () => '画师甲',
    }),
    transfer: async () => {
      throw new Error('test_must_not_start_transfer');
    },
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
    server.close();
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { service, repo };
}

test('726 站点内容键经卡片入口命中同内容本地文件，不重复建任务', async (t) => {
  const bytes = Buffer.from('content-9002');
  const f = await fixture(t, {
    local: { relPath: '画师甲/111 画师甲.jpg', bytes, contentKey: md5('content-9002') },
  });
  const result = await f.service.requestCard({ workId: 9002, pageKey: null });
  assert.equal(result.created, false);
  assert.equal(result.reason, 'local_complete');
  assert.equal(f.repo.listTasks().length, 0);
});

test('726/728 同内容跨作品经卡片入口去重，队列只保留一行', async (t) => {
  const f = await fixture(t);
  const first = await f.service.requestCard({ workId: 9002, pageKey: null });
  assert.equal(first.created, true);
  assert.equal(first.task.content_key, md5('content-9002'));
  const second = await f.service.requestCard({ workId: 9003, pageKey: null });
  assert.equal(second.created, false);
  assert.equal(second.reason, 'task_exists');
  assert.equal(second.task.id, first.task.id);
  assert.equal(f.repo.listTasks().length, 1);
});

test('726 选中不同版本时不得借用原版内容摘要', async (t) => {
  const f = await fixture(t);
  const result = await f.service.requestCard({ workId: 9004, pageKey: null });
  assert.equal(result.created, true);
  assert.equal(result.task.url, 'https://yande.re/original/9004.jpg');
  assert.equal(result.task.lossy, 1);
  assert.equal(result.task.content_key, null);
});
