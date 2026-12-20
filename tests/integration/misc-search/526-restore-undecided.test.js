// B09 整改 r6b（G-CAND-547 第 1、3 段）：真实 SQLite 跨对象重开。
// 红态：批次只剩 no_match／conflict 时 remaining:2 却恢复不到（canRestore 不存在）。
// 绿态：该批次恢复到列表；推进时对这两类不再发查询；有 pending 时只推进 pending。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createMiscSearchDomain } from '../../../src/server/wiring/misc-search.js';
import { resumableBatchOf } from '../../../src/web/misc-search/page-restore.js';

// a.png＝无命中；b.png＝同站两个不同作者（conflict）；c.png＝核实到原创。
function sources({ onQuery = () => {} } = {}) {
  return ['yande', 'iqdb', 'saucenao'].map((id) => ({
    id,
    async query(image) {
      if (id !== 'yande') return { sourceId: id, status: 'ok', candidates: [] };
      onQuery(image.relPath);
      if (image.relPath === 'b.png') {
        return {
          sourceId: id,
          status: 'ok',
          candidates: [
            { kind: 'original', originalUrl: 'https://yande.re/post/show/1', artist: { id: 'a1', name: 'A' } },
            { kind: 'original', originalUrl: 'https://yande.re/post/show/2', artist: { id: 'a2', name: 'B' } },
          ],
        };
      }
      if (image.relPath === 'c.png') {
        return {
          sourceId: id,
          status: 'ok',
          candidates: [{ kind: 'original', originalUrl: 'https://yande.re/post/show/3', artist: { id: 'a3', name: 'C' } }],
        };
      }
      return { sourceId: id, status: 'ok', candidates: [] };
    },
  }));
}

function tempRoot(t, names) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-restore-'));
  t.after(() => {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* 句柄未释放 */ }
  });
  for (const name of names) fs.writeFileSync(path.join(dir, name), Buffer.from(name));
  return dir;
}

function openDomain(dbPath, options) {
  const db = new DatabaseSync(dbPath);
  migrate(db);
  return {
    db,
    domain: createMiscSearchDomain({
      db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 2000, ...options,
    }),
  };
}

test('526 恢复：只剩 no_match／conflict 的批次重开后进入可恢复列表，推进不再发查询', async (t) => {
  const dir = tempRoot(t, ['a.png', 'b.png']);
  const dbPath = path.join(dir, 'state.db');
  let session = openDomain(dbPath, { sources: sources() });
  t.after(() => {
    try { session.db.close(); } catch { /* 已关闭 */ }
  });
  const { batchId } = session.domain.createBatch({ root: dir });
  const advanced = await session.domain.advance({ batchId, limit: 10 });
  assert.deepEqual(advanced.counts, { pending: 0, verified: 0, no_match: 1, conflict: 1, failed: 0 });
  assert.deepEqual(session.domain.close({ batchId }), { batchId, removed: 0, remaining: 2, batchKept: true });
  session.db.close();

  const calls = [];
  session = openDomain(dbPath, { sources: sources({ onQuery: (relPath) => calls.push(relPath) }) });
  const listed = session.domain.list().batches;
  assert.equal(listed.length, 1);
  assert.equal(listed[0].canRestore, true, '红态：修复前无 canRestore，remaining:2 的批次恢复不到');
  assert.equal(listed[0].canContinue, false, 'N2 保持：只剩 no_match／conflict 不再发查询');
  assert.equal(resumableBatchOf(listed)?.batchId, batchId, '页面恢复选择能取到该批次');

  const resumed = await session.domain.advance({ batchId, limit: 10 });
  assert.equal(resumed.processed, 0, '没有可查的图：推进不空转造查询');
  assert.deepEqual(calls, [], '推进时对 no_match／conflict 不再发查询');
  const after = session.domain.read({ batchId });
  assert.deepEqual(after.counts, { pending: 0, verified: 0, no_match: 1, conflict: 1, failed: 0 });
  assert.deepEqual(after.unknown.map((image) => image.relPath), ['not found/a.png'], '无命中结论原样保留');
  assert.deepEqual(after.conflict.map((image) => image.relPath), ['b.png'], '冲突结论原样保留');
});

test('526 恢复：恢复后的批次能继续推进 pending，且不重查既有的 no_match／conflict', async (t) => {
  const dir = tempRoot(t, ['a.png', 'b.png', 'c.png']);
  const dbPath = path.join(dir, 'state.db');
  let session = openDomain(dbPath, { sources: sources() });
  t.after(() => {
    try { session.db.close(); } catch { /* 已关闭 */ }
  });
  const { batchId } = session.domain.createBatch({ root: dir });
  await session.domain.advance({ batchId, limit: 2 });
  const before = session.domain.read({ batchId });
  assert.deepEqual(before.counts, { pending: 1, verified: 0, no_match: 1, conflict: 1, failed: 0 });
  assert.deepEqual(session.domain.close({ batchId }), { batchId, removed: 0, remaining: 3, batchKept: true });
  session.db.close();

  const calls = [];
  session = openDomain(dbPath, { sources: sources({ onQuery: (relPath) => calls.push(relPath) }) });
  const restored = resumableBatchOf(session.domain.list().batches);
  assert.equal(restored?.batchId, batchId, '恢复目标是被关闭但仍留未决项的同一批次');

  const resumed = await session.domain.advance({ batchId, limit: 10 });
  assert.equal(resumed.processed, 1, '只推进仍未处理的 c.png');
  assert.deepEqual(calls, ['c.png'], 'no_match／conflict 不被重查');
  assert.deepEqual(resumed.counts, { pending: 0, verified: 1, no_match: 1, conflict: 1, failed: 0 });
  assert.deepEqual(
    session.domain.read({ batchId }).groups.map((group) => group.images.map((image) => image.relPath)),
    [['c.png']],
  );
});
