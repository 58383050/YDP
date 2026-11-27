// B09 整改 r8（seq 526 / G-CAND-547 第 1、3 段）：跨会话恢复只交未决待办与未完任务，
// 已核实且完成的行不再重放；文件曾缺失、现已原样回来且当前可继续的图必须仍在恢复入口里。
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

function sources(hit) {
  return ['yande', 'iqdb', 'saucenao'].map((id) => ({
    id,
    async query(image) {
      if (id !== 'yande' || !hit) return { sourceId: id, status: 'ok', candidates: [] };
      return {
        sourceId: id,
        status: 'ok',
        candidates: [{
          kind: 'original',
          originalUrl: `https://yande.re/post/show/${image.relPath}`,
          artist: { id: `a-${image.relPath}`, name: 'A' },
        }],
      };
    },
  }));
}

function tempRoot(t, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-r8-'));
  t.after(() => {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* 句柄未释放 */ }
  });
  for (const [name, body] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), Buffer.from(body));
  return dir;
}

function openDomain(dbPath, hit) {
  const db = new DatabaseSync(dbPath);
  migrate(db);
  return {
    db,
    domain: createMiscSearchDomain({
      db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 2000, sources: sources(hit),
    }),
  };
}

test('526 恢复读面：混合 open 批次只恢复未决行，不重放已核实分组', async (t) => {
  const dir = tempRoot(t, { 'a.png': 'a', 'b.png': 'b' });
  const dbPath = path.join(dir, 'state.db');
  let session = openDomain(dbPath, true);
  t.after(() => {
    try { session.db.close(); } catch { /* 已关闭 */ }
  });

  const { batchId } = session.domain.createBatch({ root: dir });
  assert.equal((await session.domain.advance({ batchId, limit: 1 })).processed, 1);
  session.db.close();
  session = openDomain(dbPath, true);

  const listed = session.domain.list().batches;
  assert.equal(listed[0].canRestore, true);
  const full = session.domain.read({ batchId });
  assert.equal(full.counts.verified, 1, '普通读面仍是完整结果页');
  assert.equal(full.groups.length, 1);

  const resumed = session.domain.read({ batchId, restore: true });
  assert.equal(resumed.counts.verified, 0, '恢复读面不重放已核实行');
  assert.deepEqual(resumed.groups, []);
  assert.equal(resumed.counts.pending, 1);
  assert.deepEqual(resumed.pending.map((image) => image.relPath), ['b.png']);
});

test('526 恢复：文件回来的 failed(file_missing) 批次仍在恢复入口里', async (t) => {
  const dir = tempRoot(t, { 'a.png': 'keep' });
  const dbPath = path.join(dir, 'state.db');
  let session = openDomain(dbPath, true);
  t.after(() => {
    try { session.db.close(); } catch { /* 已关闭 */ }
  });

  const { batchId } = session.domain.createBatch({ root: dir });
  fs.rmSync(path.join(dir, 'a.png'));
  const missing = await session.domain.advance({ batchId, limit: 10 });
  assert.equal(missing.processed, 0);
  session.domain.close({ batchId });
  session.db.close();

  fs.writeFileSync(path.join(dir, 'a.png'), Buffer.from('keep'));
  session = openDomain(dbPath, true);

  const listed = session.domain.list().batches;
  assert.equal(listed[0].status, 'closed');
  assert.equal(listed[0].canContinue, true, '文件回来＝仍有查询活');
  assert.equal(listed[0].canRestore, true, '可继续的未完任务不得从恢复入口消失');
  assert.equal(resumableBatchOf(listed)?.batchId, batchId, '页面选批入口能选中它');

  const resumed = session.domain.read({ batchId, restore: true });
  assert.equal(resumed.counts.failed, 1, '恢复读面交出这条待重判的失败行');
  assert.deepEqual(resumed.failed.map((image) => image.relPath), ['a.png']);
});

test('526 恢复：文件仍不在的 failed(file_missing) 不算未完任务，不新增保留义务', async (t) => {
  const dir = tempRoot(t, { 'a.png': 'gone' });
  const dbPath = path.join(dir, 'state.db');
  const session = openDomain(dbPath, true);
  t.after(() => {
    try { session.db.close(); } catch { /* 已关闭 */ }
  });

  const { batchId } = session.domain.createBatch({ root: dir });
  fs.rmSync(path.join(dir, 'a.png'));
  await session.domain.advance({ batchId, limit: 10 });
  session.domain.close({ batchId });
  const listed = session.domain.list().batches;
  assert.equal(listed[0].canContinue, false);
  assert.equal(listed[0].canRestore, false, 'G547 原文未列举文件不存在，不推断保留');
});
