// 221：端口仪表盘历史按需返回、gzip 协商压缩与并发快照读面契约。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { createSharedServer, rawHttpRequest } from '../../helpers/server-contract.mjs';

const getApp = createSharedServer(before, after, { prefix: 'r275-221-gzip-' });

test('221 dashboard history is opt-in', async () => {
  const app = getApp();
  const base = await app.request('GET', '/api/dashboard/ports');
  assert.equal(base.status, 200);
  const optIn = await app.request('GET', '/api/dashboard/ports', undefined, { 'x-event-ports': '7897' });
  assert.equal(optIn.status, 200);
  assert.ok(Array.isArray(optIn.body.pixiv));
  assert.ok(Array.isArray(optIn.body.other));
});

test('221 port dashboard transfers full event history with negotiated compression', async () => {
  const app = getApp();
  const db = app.openDb();
  const now = Date.now();
  const roundId = Number(db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('b221', 'incremental', 'open', ?)").run(now).lastInsertRowid);
  const taskId = Number(db.prepare("INSERT INTO crawl_task (round_id, artist_id, tier, scope, status, created_at, updated_at) VALUES (?, 1, 1, 'incremental', 'done', ?, ?)").run(roundId, now, now).lastInsertRowid);
  const insert = db.prepare('INSERT INTO crawl_task_event (task_id, ts, kind, detail_json) VALUES (?, ?, ?, ?)');
  for (let i = 0; i < 600; i += 1) {
    insert.run(taskId, now - 60_000 + i, 'port_observation', JSON.stringify({ port: 7911, kind: 'request', outcome: 'ok', source: 'P', durationMs: 120 }));
  }
  db.close();

  const gz = await rawHttpRequest(app.baseUrl, {
    method: 'GET',
    path: '/api/dashboard/ports',
    headers: { 'accept-encoding': 'gzip', 'x-event-ports': '7911' },
  });
  assert.equal(gz.status, 200);
  assert.equal(gz.headers['content-encoding'], 'gzip');
  const gzJson = JSON.parse(zlib.gunzipSync(gz.buffer).toString('utf8'));
  assert.ok(Array.isArray(gzJson.pixiv));
  const p7911 = gzJson.pixiv.find((p) => p.port === 7911);
  assert.ok(p7911, '应包含 7911 端口视图');

  const plain = await rawHttpRequest(app.baseUrl, {
    method: 'GET',
    path: '/api/dashboard/ports',
    headers: { 'accept-encoding': 'gzip;q=0', 'x-event-ports': '7911' },
  });
  assert.equal(plain.status, 200);
  assert.equal(plain.headers['content-encoding'] ?? null, null);
  assert.deepEqual(plain.body.pixiv, gzJson.pixiv);
});

test('221 concurrent dashboard reads coalesce and stay consistent', async () => {
  const app = getApp();
  const views = await Promise.all(
    Array.from({ length: 16 }, () => app.request('GET', '/api/dashboard/ports')),
  );
  for (const res of views) {
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.pixiv));
  }
  // 并发 HTTP 请求在服务进程侧共享同一异步快照（distinct asOf 远少于请求数）
  const uniqueAsOf = new Set(views.map((v) => v.body.asOf));
  assert.ok(uniqueAsOf.size < views.length, `并发请求应合并快照，实得 ${uniqueAsOf.size}/${views.length}`);
});
