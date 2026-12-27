import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createMiscSearchDomain } from '../../../src/server/wiring/misc-search.js';
import { createMiscSearchRoutes } from '../../../src/server/misc-search/routes.js';
import { createImageReader } from '../../../src/server/misc-search/image-bytes.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';

// 526 集成：真实 SQLite + 真实迁移 + 真实 HTTP。断言「关批次删已决、留未决」与
// 「不碰图库表」，并钉住三条 HTTP 端点（建批次/推进/读四区/关闭）。
function unconnected() {
  return ['yande', 'iqdb', 'saucenao'].map((id) => ({
    id,
    async query() {
      return { sourceId: id, status: 'unavailable', reason: 'not_connected', candidates: [] };
    },
  }));
}

function oneHitSource(relPath) {
  return ['yande', 'iqdb', 'saucenao'].map((id) => ({
    id,
    async query(image) {
      if (image.relPath !== relPath || id !== 'yande') {
        return { sourceId: id, status: 'ok', candidates: [] };
      }
      return {
        sourceId: id,
        status: 'ok',
        candidates: [{ kind: 'original', originalUrl: 'https://yande.re/post/show/1', artist: { id: 'stable-1', name: 'A' } }],
      };
    },
  }));
}

function miscDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-526-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const name of ['a.png', 'b.png']) fs.writeFileSync(path.join(dir, name), Buffer.from(name));
  return dir;
}

test('526 集成：关闭批次只删本批已决逐图结果，未决项与批次进度保留', async (t) => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const dir = miscDir(t);
  const domain = createMiscSearchDomain({
    db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 1000, sources: oneHitSource('a.png'),
  });
  const { batchId } = domain.createBatch({ root: dir });
  await domain.advance({ batchId, limit: 10 });
  const before = domain.read({ batchId });
  assert.deepEqual([before.counts.verified, before.counts.no_match], [1, 1]);
  assert.deepEqual(before.groups.map((group) => group.images.map((image) => image.relPath)), [['a.png']]);
  const verifiedRow = before.groups[0].images[0];
  assert.deepEqual(verifiedRow.attempts.map((attempt) => attempt.sourceId), ['yande'], '已核实行保留已查站点');
  assert.deepEqual(verifiedRow.notQueried.map((entry) => entry.sourceId), ['iqdb', 'saucenao'], '核实即停的站点如实未查');

  const closed = domain.close({ batchId });
  assert.deepEqual(closed, { batchId, removed: 1, remaining: 1, batchKept: true });
  const after = domain.read({ batchId });
  assert.equal(after.status, 'closed');
  assert.deepEqual(after.groups, [], '分组历史不额外保留');
  assert.deepEqual(after.unknown.map((image) => image.relPath), ['not found/b.png']);
});

test('526 集成：关闭后晚到的核实结果不得写回（写回入口自带批次开放判定）', async (t) => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const dir = miscDir(t);
  let release;
  let started;
  const gate = new Promise((resolve) => { release = resolve; });
  const entered = new Promise((resolve) => { started = resolve; });
  const blocked = ['yande', 'iqdb', 'saucenao'].map((id) => ({
    id,
    async query() {
      if (id !== 'yande') return { sourceId: id, status: 'ok', candidates: [] };
      started();
      await gate;
      return {
        sourceId: id,
        status: 'ok',
        candidates: [{ kind: 'original', originalUrl: 'https://yande.re/post/show/1', artist: { id: 'stable-1', name: 'A' } }],
      };
    },
  }));
  const domain = createMiscSearchDomain({
    db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 1000, sources: blocked,
  });
  const { batchId } = domain.createBatch({ root: dir });

  const running = domain.advance({ batchId, limit: 1 });
  await entered;
  const closing = domain.close({ batchId });
  release();

  await assert.rejects(running, (error) => error.status === 400 && error.message === 'batch_closed');
  assert.deepEqual(closing, { batchId, removed: 0, remaining: 2, batchKept: true });
  const after = domain.read({ batchId });
  assert.equal(after.status, 'closed');
  assert.equal(after.counts.verified, 0, '关闭后晚到结果不得落成已核实');
  assert.deepEqual(after.groups, [], '晚到结果不得进入已核实画师分组');
  assert.equal(after.counts.pending, 2, '在途项仍如实停在未处理，不冒充已决');
});

test('526 集成：关闭不删原图、不删图库表、不碰旧状态文件', async (t) => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const dir = miscDir(t);
  const legacyState = path.join(dir, '.yande_state.json');
  fs.writeFileSync(legacyState, '{"old":true}');
  const libraryRowsBefore = db.prepare('SELECT COUNT(*) AS n FROM local_file').get().n;

  const domain = createMiscSearchDomain({
    db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 1000, sources: oneHitSource('a.png'),
  });
  const { batchId } = domain.createBatch({ root: dir });
  await domain.advance({ batchId, limit: 10 });
  domain.close({ batchId });

  assert.deepEqual(fs.readdirSync(dir).sort(), ['.yande_state.json', 'a.png', 'not found'], '用户目录内容不被改动');
  assert.equal(fs.readFileSync(legacyState, 'utf8'), '{"old":true}');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM local_file').get().n, libraryRowsBefore);
});

test('526 集成 HTTP：建批次 → 推进 → 读四区 → 关闭', async (t) => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const dir = miscDir(t);
  const domain = createMiscSearchDomain({
    db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 1000, sources: oneHitSource('a.png'),
  });
  const server = http.createServer(createHandler({
    routes: createMiscSearchRoutes({ miscSearch: domain }),
    staticRoot: null,
  }));
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections?.();
    server.close();
  });
  const base = `http://127.0.0.1:${port}`;
  const post = async (p, body) => {
    const res = await fetch(base + p, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    });
    return { status: res.status, body: await res.json() };
  };

  const created = await post('/api/misc-search/batches', { root: dir });
  assert.equal(created.status, 200);
  assert.equal(created.body.total, 2);
  const { batchId } = created.body;

  const advanced = await post(`/api/misc-search/batches/${batchId}/advance`, { limit: 10 });
  assert.equal(advanced.status, 200);
  assert.equal(advanced.body.processed, 2);
  assert.deepEqual(advanced.body.counts, { pending: 0, verified: 1, no_match: 1, conflict: 0, failed: 0 });

  const read = await fetch(`${base}/api/misc-search/batches/${batchId}`);
  const view = await read.json();
  assert.equal(read.status, 200);
  assert.deepEqual(view.groups.map((group) => group.viewArtist.state), ['unregistered']);
  assert.deepEqual(view.unknown.map((image) => image.relPath), ['not found/b.png']);

  const closed = await post(`/api/misc-search/batches/${batchId}/close`);
  assert.equal(closed.status, 200);
  assert.deepEqual(closed.body, { batchId, removed: 1, remaining: 1, batchKept: true });
});

test('526 集成 HTTP：默认来源零外连，三站如实报未接入并留待重试', async (t) => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const dir = miscDir(t);
  const domain = createMiscSearchDomain({
    db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 1000, sources: unconnected(),
  });
  const { batchId } = domain.createBatch({ root: dir });
  await domain.advance({ batchId, limit: 10 });
  const read = domain.read({ batchId });

  assert.equal(read.counts.failed, 2, '未接入算失败待重试，不得写成无命中');
  assert.equal(read.counts.no_match, 0);
  assert.equal(read.failed[0].failureReason, 'not_connected');
  assert.deepEqual(read.failed[0].attempts.map((attempt) => attempt.sourceId), ['yande', 'iqdb', 'saucenao']);
});

test('524 集成 HTTP：缩略图读面返回原始文件字节与真实类型，只按 batch+image 定位', async (t) => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const dir = miscDir(t);
  const domain = createMiscSearchDomain({
    db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 1000, sources: unconnected(),
  });
  const server = http.createServer(createHandler({
    routes: createMiscSearchRoutes({ miscSearch: domain }),
    staticRoot: null,
  }));
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections?.();
    server.close();
  });

  const { batchId } = domain.createBatch({ root: dir });
  await domain.advance({ batchId, limit: 10 });
  const view = domain.read({ batchId });
  const imageId = view.failed.find((image) => image.relPath === 'a.png').imageId;
  const res = await fetch(`http://127.0.0.1:${port}/api/misc-search/batches/${batchId}/images/${imageId}/thumb`);
  const bytes = Buffer.from(await res.arrayBuffer());

  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'image/png');
  assert.equal(bytes.equals(fs.readFileSync(path.join(dir, 'a.png'))), true, '字节与原始文件一致');
  assert.equal(bytes.length, 5, '长度即原文件长度，不做二次编码');

  const other = await fetch(`http://127.0.0.1:${port}/api/misc-search/batches/${batchId + 1}/images/${imageId}/thumb`);
  assert.equal(other.status, 404, '跨批次不得取到同一行');
  assert.equal((await other.json()).error, 'batch_not_found');
});

test('524 集成 HTTP：文件缺失返回 404 且该行仍在读面可见；非图像返回 415，不落 500', async (t) => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const dir = miscDir(t);
  const domain = createMiscSearchDomain({
    db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 1000, sources: unconnected(),
  });
  const server = http.createServer(createHandler({
    routes: createMiscSearchRoutes({ miscSearch: domain }),
    staticRoot: null,
  }));
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections?.();
    server.close();
  });

  const { batchId } = domain.createBatch({ root: dir });
  await domain.advance({ batchId, limit: 10 });
  const target = domain.read({ batchId }).failed.find((image) => image.relPath === 'a.png');
  fs.rmSync(path.join(dir, 'a.png'));

  const missing = await fetch(`http://127.0.0.1:${port}/api/misc-search/batches/${batchId}/images/${target.imageId}/thumb`);
  assert.equal(missing.status, 404);
  assert.equal((await missing.json()).error, 'image_file_missing');
  const after = domain.read({ batchId });
  assert.deepEqual(after.failed.map((image) => image.relPath).sort(), ['a.png', 'b.png'], '行仍如实列出');

  const reader = createImageReader({ fsOps: fs });
  assert.throws(
    () => reader.read({ rootPath: dir, relPath: 'note.txt' }),
    { status: 415, message: 'image_not_supported' },
  );
});

test('526 集成 HTTP：limit 按张数截断，分次推进续上同一批进度', async (t) => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const dir = miscDir(t);
  const domain = createMiscSearchDomain({
    db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 1000, sources: unconnected(),
  });
  const { batchId } = domain.createBatch({ root: dir });

  const first = await domain.advance({ batchId, limit: 1 });
  assert.deepEqual([first.processed, first.counts.pending], [1, 1], '只问一张，另一张仍未处理');
  const second = await domain.advance({ batchId, limit: 1 });
  assert.deepEqual([second.processed, second.counts.pending], [1, 0], '下一次接着问剩下那张');
  const third = await domain.advance({ batchId, limit: 1 });
  assert.deepEqual([third.processed, third.counts.failed], [1, 2], '两张都失败待重试：limit 内重问一张，不卡死在 0');
});

test('526 路由：根目录文本只由枚举域校验，路由不重复同一判定', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const domain = createMiscSearchDomain({
    db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 1000, sources: unconnected(),
  });
  const createBatchRoute = createMiscSearchRoutes({ miscSearch: domain })
    .find((route) => route.method === 'POST' && route.path === '/api/misc-search/batches');
  assert.throws(() => createBatchRoute.handler({ body: {} }), { status: 400, message: 'search_root_required' });
  assert.throws(() => createBatchRoute.handler({ body: { root: '   ' } }), { status: 400, message: 'search_root_required' });
});

test('526 集成：内容变了不复用旧结论，重跑后按新内容重新判定', async (t) => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const dir = miscDir(t);
  const oldHash = (await import('node:crypto')).createHash('sha256').update(Buffer.from('a.png')).digest('hex');
  const stale = (image) => image.sha256 === oldHash && image.relPath === 'a.png';
  const sources = ['yande', 'iqdb', 'saucenao'].map((id) => ({
    id,
    async query(image) {
      if (id === 'yande' && stale(image)) {
        return { sourceId: id, status: 'ok', candidates: [
          { kind: 'original', originalUrl: 'https://yande.re/post/show/1', artist: { id: 'stable-1', name: 'A' } },
        ] };
      }
      return { sourceId: id, status: 'ok', candidates: [] };
    },
  }));
  const domain = createMiscSearchDomain({
    db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 1000, sources,
  });
  const { batchId } = domain.createBatch({ root: dir });
  await domain.advance({ batchId, limit: 10 });
  assert.equal(domain.read({ batchId }).counts.verified, 1);

  fs.writeFileSync(path.join(dir, 'a.png'), Buffer.from('changed content'));
  await domain.advance({ batchId, limit: 10 });
  const after = domain.read({ batchId });
  assert.deepEqual(after.counts, { pending: 0, verified: 0, no_match: 2, conflict: 0, failed: 0 }, '旧结论作废，按新内容重判');
  assert.deepEqual(after.groups, []);
});

test('526 集成：文件在批次存续期间消失 → 如实落 failed(file_missing)，不复用旧结论', async (t) => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const dir = miscDir(t);
  const domain = createMiscSearchDomain({
    db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 1000, sources: oneHitSource('a.png'),
  });
  const { batchId } = domain.createBatch({ root: dir });
  await domain.advance({ batchId, limit: 10 });
  fs.rmSync(path.join(dir, 'a.png'));

  await domain.advance({ batchId, limit: 10 });
  const read = domain.read({ batchId });
  assert.equal(read.counts.verified, 0);
  assert.equal(read.counts.failed, 1);
  assert.equal(read.failed[0].failureReason, 'file_missing');
});

test('526 集成：来源限流待重试 → 下次推进重新查询，恢复后落已核实', async (t) => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const dir = miscDir(t);
  let calls = 0;
  const flaky = ['yande', 'iqdb', 'saucenao'].map((id) => ({
    id,
    async query(image) {
      if (id !== 'yande' || image.relPath !== 'a.png') return { sourceId: id, status: 'ok', candidates: [] };
      calls += 1;
      if (calls === 1) return { sourceId: id, status: 'limited', reason: 'rate_limited', candidates: [] };
      return {
        sourceId: id,
        status: 'ok',
        candidates: [{ kind: 'original', originalUrl: 'https://yande.re/post/show/1', artist: { id: 'stable-1', name: 'A' } }],
      };
    },
  }));
  const domain = createMiscSearchDomain({
    db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 1000, sources: flaky,
  });
  const { batchId } = domain.createBatch({ root: dir });

  await domain.advance({ batchId, limit: 10 });
  assert.equal(domain.read({ batchId }).counts.failed, 1, '第一次限流：如实落待重试');

  const second = await domain.advance({ batchId, limit: 10 });
  assert.equal(second.processed, 1, '第二次推进必须重新查那张待重试的图');
  const read = domain.read({ batchId });
  assert.deepEqual([read.counts.verified, read.counts.failed, read.counts.no_match], [1, 0, 1]);
  assert.deepEqual(read.groups.map((group) => group.images.map((image) => image.relPath)), [['a.png']]);
});

function hitSource(relPath, artist, { gate } = {}) {
  return ['yande', 'iqdb', 'saucenao'].map((id) => ({
    id,
    async query(image) {
      if (id !== 'yande' || image.relPath !== relPath) return { sourceId: id, status: 'ok', candidates: [] };
      if (gate) await gate.wait();
      return {
        sourceId: id,
        status: 'ok',
        candidates: [{ kind: 'original', originalUrl: `https://${artist}.example/1`, artist: { id: artist, name: artist } }],
      };
    },
  }));
}

test('526 集成：关闭后在途晚到结果不得写回，且点继续仍能推进未决项（真实 SQLite 跨对象）', async (t) => {
  const dir = miscDir(t);
  const dbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-526-db-'));
  const dbFile = path.join(dbDir, 'misc.db');
  const open = () => {
    const db = new DatabaseSync(dbFile);
    migrate(db);
    return db;
  };
  const dbA = open();
  const dbB = open();
  t.after(() => {
    dbA.close();
    dbB.close();
    fs.rmSync(dbDir, { recursive: true, force: true });
  });

  let releaseLate;
  let enteredLate;
  const gate = new Promise((resolve) => { releaseLate = resolve; });
  const entered = new Promise((resolve) => { enteredLate = resolve; });
  // A＝关闭前发起的在途查询（停在 yande）；B＝用户点继续后的推进，两者结果可区分。
  const domainA = createMiscSearchDomain({
    db: dbA,
    identityRepo: createIdentityRepository(dbA),
    fsOps: fs,
    clock: () => 1000,
    sources: hitSource('a.png', 'late', { gate: { wait: () => { enteredLate(); return gate; } } }),
  });
  const domainB = createMiscSearchDomain({
    db: dbB, identityRepo: createIdentityRepository(dbB), fsOps: fs, clock: () => 1000, sources: hitSource('a.png', 'live'),
  });

  const { batchId } = domainA.createBatch({ root: dir });
  const inFlight = domainA.advance({ batchId, limit: 1 });
  await entered;

  const closed = domainB.close({ batchId });
  assert.deepEqual(closed, { batchId, removed: 0, remaining: 2, batchKept: true }, '关闭只留未决项');
  const resumed = await domainB.advance({ batchId, limit: 1 });
  assert.equal(resumed.processed, 1, '点继续后仍能推进未决项（F04 保持闭合）');

  releaseLate();
  await assert.rejects(inFlight, (error) => error.status === 400 && error.message === 'batch_closed');

  const after = domainB.read({ batchId });
  assert.equal(after.status, 'open');
  assert.equal(after.counts.verified, 1, '晚到结果不得再落一条已核实');
  assert.deepEqual(after.groups.map((group) => [group.images[0].verifiedArtist.name, group.images[0].originalUrl]),
    [['live', 'https://live.example/1']], '已核实内容是继续后的写入，不是关闭前在途结果');

  const rest = await domainB.advance({ batchId, limit: 5 });
  assert.equal(rest.processed, 1, '剩余未决项仍可继续推进');
  assert.deepEqual(rest.counts, { pending: 0, verified: 1, no_match: 1, conflict: 0, failed: 0 });
});
