// B09 整改 r4（F04 / G-CAND-547 第 3 段）：跨会话重开后「继续」未决与未完任务。
// 判据不是「能看见」而是「能推进」：真实 SQLite 文件 + 新库对象重开 + 新域对象，
// 从被恢复的 closed 批次实际推进未决行，且该批次既有的 no_match／failed 证据与检查点仍在。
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
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';

// 每张图本次查询的期望行为由调用方按阶段给：hit（yande 核实到原创）／limited（限流待重试）／none（无命中）。
function sourcesBy(behaviour) {
  return ['yande', 'iqdb', 'saucenao'].map((id) => ({
    id,
    async query(image) {
      if (id !== 'yande') return { sourceId: id, status: 'ok', candidates: [] };
      const mode = behaviour(image.relPath);
      if (mode === 'hit') {
        return {
          sourceId: id,
          status: 'ok',
          candidates: [{
            kind: 'original',
            originalUrl: `https://yande.re/post/show/${image.relPath}`,
            artist: { id: `a-${image.relPath}`, name: 'A' },
          }],
        };
      }
      if (mode === 'limited') return { sourceId: id, status: 'limited', reason: 'rate_limited', candidates: [] };
      return { sourceId: id, status: 'ok', candidates: [] };
    },
  }));
}

function tempRoot(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-continue-'));
  // Windows 下库文件被占用时 rm 会 EPERM：清理失败不掩盖用例结论（目录在临时区）。
  t.after(() => {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* 句柄未释放 */ }
  });
  for (const name of ['a.png', 'b.png', 'c.png', 'd.png']) fs.writeFileSync(path.join(dir, name), Buffer.from(name));
  return dir;
}

// 关库前把批次推进成「已核实 1 / 无命中 1 / 失败待重试 1 / 未处理 1」再关闭：
// 关闭只删已决行，于是剩下的三行正是规则要求跨会话保留的未决证据与检查点。
async function closeWithUndecided({ db, dir, t }) {
  const domain = createMiscSearchDomain({
    db,
    identityRepo: createIdentityRepository(db),
    fsOps: fs,
    clock: () => 1000,
    sources: sourcesBy((relPath) => ({ 'a.png': 'hit', 'c.png': 'limited' }[relPath] ?? 'none')),
  });
  const { batchId } = domain.createBatch({ root: dir });
  await domain.advance({ batchId, limit: 1 });
  await domain.advance({ batchId, limit: 2 });
  const closed = domain.close({ batchId });
  assert.deepEqual(closed, { batchId, removed: 1, remaining: 3, batchKept: true });
  return batchId;
}

function reopen(dbPath) {
  const db = new DatabaseSync(dbPath);
  const domain = createMiscSearchDomain({
    db,
    identityRepo: createIdentityRepository(db),
    fsOps: fs,
    clock: () => 2000,
    sources: sourcesBy((relPath) => (relPath === 'b.png' ? 'none' : 'hit')),
  });
  return { db, domain };
}

test('526 继续：真实 SQLite 重开后，从被恢复的 closed 批次推进未决项，旧 no_match／failed 证据与检查点不丢', async (t) => {
  const dir = tempRoot(t);
  const dbPath = path.join(dir, 'state.db');
  let db = new DatabaseSync(dbPath);
  t.after(() => {
    try { db.close(); } catch { /* 已关闭 */ }
  });
  migrate(db);
  const batchId = await closeWithUndecided({ db, dir, t });
  db.close();

  const second = reopen(dbPath);
  db = second.db;

  // 红态复现点：修复前这里抛 400 batch_closed（「关闭即不可推进」），继续路径不存在。
  const advanced = await second.domain.advance({ batchId, limit: 10 });
  assert.equal(advanced.batchId, batchId, '继续的是被恢复的同一批次，不是新建第二批');
  assert.equal(advanced.processed, 2, '未处理项与失败待重试项各推进一次；no_match 不静默重问');
  assert.deepEqual(advanced.counts, { pending: 0, verified: 2, no_match: 1, conflict: 0, failed: 0 });

  const after = second.domain.read({ batchId });
  assert.equal(after.status, 'open', '继续查询时批次重新进入进行中');
  assert.deepEqual(after.unknown.map((image) => image.relPath), ['not found/b.png'], '既有无命中结论原样留在本批次');
  assert.deepEqual(
    after.unknown[0].attempts.map((attempt) => attempt.sourceId),
    ['yande', 'iqdb', 'saucenao'],
    '无命中行的逐站查询检查点跨会话保留',
  );
  assert.deepEqual(
    after.groups.map((group) => group.images.map((image) => image.relPath)).sort(),
    [['c.png'], ['d.png']],
    '继续后核实到的画师分组进入结果视图',
  );
});

test('526 继续：重开后失败行的真实原因与检查点仍可读，且该批次被标为可继续', async (t) => {
  const dir = tempRoot(t);
  const dbPath = path.join(dir, 'state.db');
  let db = new DatabaseSync(dbPath);
  t.after(() => {
    try { db.close(); } catch { /* 已关闭 */ }
  });
  migrate(db);
  const batchId = await closeWithUndecided({ db, dir, t });
  db.close();

  const second = reopen(dbPath);
  db = second.db;

  const listed = second.domain.list().batches;
  assert.equal(listed.length, 1);
  assert.equal(listed[0].status, 'closed');
  assert.equal(listed[0].canContinue, true, 'closed 但仍留未决＝可继续，由服务端交出唯一判定');
  assert.deepEqual(listed[0].counts, { pending: 1, verified: 0, no_match: 1, conflict: 0, failed: 1 });

  const read = second.domain.read({ batchId });
  assert.equal(read.canContinue, true);
  assert.deepEqual(read.pending.map((image) => image.relPath), ['d.png']);
  assert.equal(read.failed[0].relPath, 'c.png');
  assert.equal(read.failed[0].failureReason, 'rate_limited', '失败原因不是「无命中」，原样保留');
  assert.equal(read.failed[0].attempts[0].reason, 'rate_limited', '限流检查点跨会话保留，下次接着问');
});

test('526 继续 HTTP：重开后按批次发现 → 推进 closed 批次，走真实路由不返回 400', async (t) => {
  const dir = tempRoot(t);
  const dbPath = path.join(dir, 'state.db');
  let db = new DatabaseSync(dbPath);
  t.after(() => {
    try { db.close(); } catch { /* 已关闭 */ }
  });
  migrate(db);
  const batchId = await closeWithUndecided({ db, dir, t });
  db.close();

  const second = reopen(dbPath);
  db = second.db;
  const server = http.createServer(createHandler({
    routes: createMiscSearchRoutes({ miscSearch: second.domain }),
    staticRoot: null,
  }));
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections?.();
    server.close();
  });
  const base = `http://127.0.0.1:${port}`;

  const listRes = await fetch(`${base}/api/misc-search/batches`);
  const list = await listRes.json();
  assert.equal(listRes.status, 200);
  assert.equal(list.batches[0].batchId, batchId);
  assert.equal(list.batches[0].canContinue, true);

  const advanceRes = await fetch(`${base}/api/misc-search/batches/${batchId}/advance`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ limit: 10 }),
  });
  const advanced = await advanceRes.json();
  assert.equal(advanceRes.status, 200, '关闭批次继续查询不得再被 400 batch_closed 拒绝');
  assert.equal(advanced.processed, 2);
  assert.deepEqual(advanced.counts, { pending: 0, verified: 2, no_match: 1, conflict: 0, failed: 0 });

  const readRes = await fetch(`${base}/api/misc-search/batches/${batchId}`);
  const view = await readRes.json();
  assert.equal(view.status, 'open');
  assert.equal(view.counts.pending, 0, '未处理项已清零');
  assert.equal(view.counts.no_match, 1, '无命中结论原样保留在批次里');
  assert.equal(view.canContinue, false, '只剩已判定的 no_match：继续反查无活可干，任务已收尾');
});
