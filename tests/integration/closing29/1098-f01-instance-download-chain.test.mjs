// seq 88 / G-CAND-94（CLOSING-29 F-01）：实例验收必须与正式下载卡片链同一准入——
// 站点识别、文件名/目标路径与取件提交都走正式实现；正式链不接受的来源不得验收为 active。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import sharp from 'sharp';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createDownloadUnitService } from '../../../src/server/download/service.js';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { listenFree } from '../_listen.js';

const REAL_PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();

async function startBooru(t, { imagePath = '/data/1.jpg', relative = false } = {}) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === imagePath) {
      res.writeHead(200, { 'Content-Type': 'image/png' }).end(REAL_PNG);
      return;
    }
    if (url.pathname === '/post.json') {
      if (url.searchParams.get('login') === 'invalid') {
        res.writeHead(403, { 'Content-Type': 'application/json' }).end('[]');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify([
        {
          id: 1,
          md5: 'a',
          file_url: relative ? imagePath : `http://${req.headers.host}${imagePath}`,
          tags: 'artist:alice',
        },
      ]));
      return;
    }
    if (url.pathname === '/artist.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
        .end(JSON.stringify([{ id: 1, name: 'alice' }]));
      return;
    }
    if (url.pathname === '/tag.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
        .end(JSON.stringify([{ id: 1, name: 'alice' }]));
      return;
    }
    res.writeHead(404).end();
  });
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return `http://127.0.0.1:${port}`;
}

function registryIn(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  return { db, registry: createAdapterRegistry(db) };
}

function stubRepo() {
  const tasks = [];
  return {
    tasks,
    findActive: () => null,
    listTasks: () => tasks,
    createTask: (input) => {
      const task = { id: tasks.length + 1, ...input };
      tasks.push(task);
      return task;
    },
  };
}

test('1098 实例验收必须能通过正式下载准入（站点/文件名/目标路径）', async (t) => {
  const origin = await startBooru(t);
  const { registry } = registryIn(t);
  const result = await registry.runVerification('X', origin);
  assert.equal(result.passed, true);

  // 正式卡片链：resolved.source 来自卡片版本行，不再只按下载 URL 主机推断。
  const resolved = await createCardResolver({
    cardOf: () => ({
      artistId: 5,
      tags: [],
      sources: [{ source: 'X', sourcePid: '1', status: 'ok' }],
    }),
    priority: { pick: () => 'X' },
    clients: () => ({
      fetchPosts: async () => ({
        ok: true,
        works: [{ fileUrl: `${origin}/data/1.jpg`, tags: [] }],
      }),
    }),
    session: () => null,
    artistNameOf: () => 'alice',
  })({ workId: 1, pageKey: null });
  assert.equal(resolved.source, 'X', '卡片解析必须给出作品来源，不靠 URL 主机二次推断');

  const repo = stubRepo();
  const service = createDownloadUnitService({
    repo,
    libraryRepo: { getFolder: () => null, listFiles: () => [], listAllFiles: () => [] },
    rootOf: () => `${origin}-library`,
    resolveCard: async () => resolved,
    clock: () => 1,
    runEpoch: 1,
    deferred: { hold() {}, release() {} },
  });
  const accepted = await service.requestCard({ workId: 1, pageKey: null, tier: 'original', force: true });
  assert.equal(accepted.created, true);
  const target = repo.tasks[0].targetRelPath;
  assert.match(target, /alice/, '目标路径经正式命名与画师目录');
  assert.match(target, /127\.0\.0\.1/, '实例来源的文件名带来源主机，避免跨站同号相撞');
  assert.match(target, /\.jpg$/, '扩展名取自实际下载 URL');
});

test('1098 正式链无法命名的下载 URL 不得通过实例验收', async (t) => {
  const origin = await startBooru(t, { imagePath: '/download' });
  const { registry } = registryIn(t);
  const result = await registry.runVerification('X', origin);
  assert.equal(result.passed, false);
  assert.equal(result.failedStage, 'original_image');
  assert.match(result.failed.at(-1).outcome, /card_source_unknown/);
  assert.equal(registry.getState('X'), undefined);
});

test('1098 适配器交付的相对原图地址与正式链同一事实，不得由验收补全', async (t) => {
  // Moebooru 实例只给 file_url=/data/1.png；正式卡片链按适配器交付值取件，
  // 无基址 URL 在命名/准入处即被拒绝。验收不得用实例 origin 自行补全后放行。
  const origin = await startBooru(t, { relative: true });
  const { registry } = registryIn(t);
  const result = await registry.runVerification('X', origin);
  assert.equal(result.passed, false);
  assert.equal(result.failedStage, 'original_image');
  assert.match(result.failed.at(-1).outcome, /card_source_unknown/);
  assert.equal(registry.getState('X'), undefined, '正式链无法下载的来源不得验收为 active');
});

test('1098 适配器响应 id 为 null 或含 null 条目不得通过协议阶段', async (t) => {
  for (const body of [[{ id: null, md5: 'a', file_url: '/data/1.jpg', tags: 'artist:alice' }], [null]]) {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (url.pathname === '/post.json') {
        if (url.searchParams.get('login') === 'invalid') {
          res.writeHead(403).end('[]');
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
        return;
      }
      res.writeHead(404).end();
    });
    const port = await listenFree(server);
    t.after(() => new Promise((resolve) => server.close(resolve)));
    const { registry } = registryIn(t);
    const result = await registry.runVerification('X', `http://127.0.0.1:${port}`);
    assert.equal(result.passed, false, `正文 ${JSON.stringify(body)} 不具作品身份`);
    assert.equal(result.failedStage, 'protocol_compat');
  }
});

test('1098 验收与正式卡片链消费适配器交付的同一 URL 事实', async (t) => {
  // Moebooru 实例只给 file_url=/data/1.jpg；验收与正式链都必须按原值解释，
  // 任何一侧用实例 origin 补全都会让同一份作品源数据出现两个地址事实（F-01）。
  const origin = await startBooru(t, { relative: true });
  const { registry } = registryIn(t);
  const verified = await registry.runVerification('X', origin);
  assert.equal(verified.passed, false, '正式链拒绝的地址不得验收通过');
  assert.equal(verified.failedStage, 'original_image');
  assert.match(verified.failed.at(-1).outcome, /card_source_unknown/);

  // 正式链用同一适配器读同一份作品 JSON，file_url 保持相对地址原值。
  const resolved = await createCardResolver({
    cardOf: () => ({
      artistId: 5,
      tags: [],
      sources: [{ source: 'X', sourcePid: '1', status: 'ok' }],
    }),
    priority: { pick: () => 'X' },
    clients: () => createMoebooruClient({ origin }),
    session: () => null,
    artistNameOf: () => 'alice',
  })({ workId: 1, pageKey: null });
  assert.equal(resolved.url, '/data/1.jpg', '卡片链消费适配器原值，不补全基址');

  const repo = stubRepo();
  const service = createDownloadUnitService({
    repo,
    libraryRepo: { getFolder: () => null, listFiles: () => [], listAllFiles: () => [] },
    rootOf: () => `${origin}-library`,
    resolveCard: async () => resolved,
    clock: () => 1,
    runEpoch: 1,
    deferred: { hold() {}, release() {} },
  });
  await assert.rejects(
    () => service.requestCard({ workId: 1, pageKey: null, tier: 'original', force: true }),
    (err) => err.status === 400 && err.message === 'card_source_unknown',
    '正式链对无基址地址的拒绝与验收结论一致',
  );
  assert.equal(repo.tasks.length, 0, '正式链不得为无基址地址建任务');
});
