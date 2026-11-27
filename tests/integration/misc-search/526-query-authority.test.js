// B09 整改 r7b（seq 526 / G-CAND-547）：「要不要再问这张图」只有一个权威 planQuery。
// 读面 canContinue 与推进面 advance 在 ①内容漂移 ②failed(file_missing) 文件回来 ③批次重开
// 三种可达状态下必须同结论：读面说有活 当且仅当 推进确实处理了至少一张图。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createMiscSearchDomain } from '../../../src/server/wiring/misc-search.js';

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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-r7b-'));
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

test('526 再查单一权威：内容漂移后读面与推进面同结论，重判后旧结论被替换', async (t) => {
  const dir = tempRoot(t, { 'a.png': 'v1' });
  const dbPath = path.join(dir, 'state.db');
  let session = openDomain(dbPath, false);
  t.after(() => {
    try { session.db.close(); } catch { /* 已关闭 */ }
  });

  const { batchId } = session.domain.createBatch({ root: dir });
  assert.equal((await session.domain.advance({ batchId, limit: 10 })).processed, 1);
  session.domain.close({ batchId });
  session.db.close();

  fs.writeFileSync(path.join(dir, 'a.png'), Buffer.from('v2'));
  session = openDomain(dbPath, true);

  const before = session.domain.read({ batchId });
  const advanced = await session.domain.advance({ batchId, limit: 10 });
  assert.equal(before.canContinue, advanced.processed > 0, '读面说没活、推进却处理了图（红态）');
  assert.equal(advanced.processed, 1, '图内容变了仍能重判');
  assert.deepEqual(advanced.counts, { pending: 0, verified: 1, no_match: 0, conflict: 0, failed: 0 });

  const after = session.domain.read({ batchId });
  assert.equal(after.canContinue, false, '重判完成后读面与推进面一致收尾');
  assert.equal(after.counts.verified, 1, '旧 no_match 结论已被新结论替换');
});

test('526 再查单一权威：failed(file_missing) 文件不在时不发查询，回来后可重判', async (t) => {
  const dir = tempRoot(t, { 'a.png': 'bee' });
  const dbPath = path.join(dir, 'state.db');
  let session = openDomain(dbPath, false);
  t.after(() => {
    try { session.db.close(); } catch { /* 已关闭 */ }
  });

  const { batchId } = session.domain.createBatch({ root: dir });
  fs.rmSync(path.join(dir, 'a.png'));
  const absentAdvance = await session.domain.advance({ batchId, limit: 10 });
  const absent = session.domain.read({ batchId });
  assert.equal(absent.canContinue, false, '文件不在＝没有查询活，按钮不该点得动');
  assert.equal(absentAdvance.processed, 0, '推进不得假称处理过');
  assert.deepEqual(absent.counts, { pending: 0, verified: 0, no_match: 0, conflict: 0, failed: 1 });
  session.db.close();

  fs.writeFileSync(path.join(dir, 'a.png'), Buffer.from('bee'));
  session = openDomain(dbPath, true);
  const back = session.domain.read({ batchId });
  const advanced = await session.domain.advance({ batchId, limit: 10 });
  assert.equal(back.canContinue, advanced.processed > 0, '文件回来后读面与推进面必须同结论（红态）');
  assert.equal(advanced.processed, 1, 'file_missing 的图在文件回来后仍能重判');
  assert.deepEqual(advanced.counts, { pending: 0, verified: 1, no_match: 0, conflict: 0, failed: 0 });
  assert.equal(session.domain.read({ batchId }).canContinue, false);
});

test('526 同根复用：内容漂移的 open 批次仍是未完成任务，重新开始沿用同一批次', async (t) => {
  const dir = tempRoot(t, { 'a.png': 'c1' });
  const dbPath = path.join(dir, 'state.db');
  const session = openDomain(dbPath, false);
  t.after(() => {
    try { session.db.close(); } catch { /* 已关闭 */ }
  });

  const { batchId } = session.domain.createBatch({ root: dir });
  await session.domain.advance({ batchId, limit: 10 });
  fs.writeFileSync(path.join(dir, 'a.png'), Buffer.from('c2'));
  const again = session.domain.createBatch({ root: dir });
  assert.equal(again.reused, true, '漂移行仍有查询活＝同一未完成任务');
  assert.equal(again.batchId, batchId);
  assert.equal(session.domain.list().batches.length, 1);
});

test('526 再查单一权威：普通 pending 行可继续，推进后按同一判定收尾', async (t) => {
  const dir = tempRoot(t, { 'a.png': 'p1' });
  const dbPath = path.join(dir, 'state.db');
  const session = openDomain(dbPath, false);
  t.after(() => {
    try { session.db.close(); } catch { /* 已关闭 */ }
  });

  const { batchId } = session.domain.createBatch({ root: dir });
  assert.equal(session.domain.read({ batchId }).canContinue, true);
  assert.equal((await session.domain.advance({ batchId, limit: 10 })).processed, 1);
  assert.equal(session.domain.read({ batchId }).canContinue, false);
});
