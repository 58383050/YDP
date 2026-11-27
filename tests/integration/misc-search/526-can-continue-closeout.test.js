// B09 整改 r5b（N2 / G-CAND-547 第 3 段）：真实 SQLite 文件 + 新库对象重开。
// 红态：批次只剩 no_match 时 canContinue 仍为真，点继续 processed:0，批次收不了尾。
// 绿态：这类批次 canContinue 为假；仍有真实待办（pending／待重试 failed）时仍为真且能推进。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createMiscSearchDomain } from '../../../src/server/wiring/misc-search.js';

function sourcesBy(behaviour) {
  return ['yande', 'iqdb', 'saucenao'].map((id) => ({
    id,
    async query(image) {
      if (id !== 'yande') return { sourceId: id, status: 'ok', candidates: [] };
      if (behaviour(image.relPath) === 'hit') {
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
      return { sourceId: id, status: 'ok', candidates: [] };
    },
  }));
}

function tempRoot(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-n2-'));
  t.after(() => {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* 句柄未释放 */ }
  });
  for (const name of ['a.png', 'b.png', 'c.png']) fs.writeFileSync(path.join(dir, name), Buffer.from(name));
  return dir;
}

function openDomain(dbPath, behaviour) {
  const db = new DatabaseSync(dbPath);
  migrate(db);
  return {
    db,
    domain: createMiscSearchDomain({
      db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 2000, sources: sourcesBy(behaviour),
    }),
  };
}

test('526 收尾：重开后只剩 no_match 的批次不可继续，点继续不再 processed:0 空转', async (t) => {
  const dir = tempRoot(t);
  const dbPath = path.join(dir, 'state.db');
  let session = openDomain(dbPath, () => 'none');
  t.after(() => {
    try { session.db.close(); } catch { /* 已关闭 */ }
  });
  const { batchId } = session.domain.createBatch({ root: dir });
  await session.domain.advance({ batchId, limit: 10 });
  session.db.close();

  session = openDomain(dbPath, () => 'hit');
  const read = session.domain.read({ batchId });
  assert.deepEqual(read.counts, { pending: 0, verified: 0, no_match: 3, conflict: 0, failed: 0 });
  assert.equal(read.canContinue, false, 'no_match 是已判定结果，不是待办');

  const listed = session.domain.list().batches;
  assert.equal(listed.length, 1);
  assert.equal(listed[0].canContinue, false, '批次发现面与服务端读面交出同一判定');
});

test('526 收尾：重开后仍有待办时可继续，并推进到只剩 no_match 后转为不可继续', async (t) => {
  const dir = tempRoot(t);
  const dbPath = path.join(dir, 'state.db');
  let session = openDomain(dbPath, (relPath) => (relPath === 'a.png' ? 'none' : 'hit'));
  t.after(() => {
    try { session.db.close(); } catch { /* 已关闭 */ }
  });
  const { batchId } = session.domain.createBatch({ root: dir });
  await session.domain.advance({ batchId, limit: 1 });
  session.db.close();

  session = openDomain(dbPath, () => 'none');
  const resumed = await session.domain.advance({ batchId, limit: 10 });
  assert.equal(resumed.processed, 2, '仍有真实待办：继续能推进，不是空转');

  const read = session.domain.read({ batchId });
  assert.deepEqual(read.counts, { pending: 0, verified: 0, no_match: 3, conflict: 0, failed: 0 });
  assert.equal(read.canContinue, false, '推进到只剩已判定结果即收尾');
});
