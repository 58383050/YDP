// B09 整改 r3（F04）：真实 SQLite 文件 + 新域对象重开，验证批次发现、pending 区与同目录接管。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createMiscSearchDomain } from '../../../src/server/wiring/misc-search.js';

function sources() {
  return ['yande', 'iqdb', 'saucenao'].map((id) => ({
    id,
    async query() {
      return { sourceId: id, status: 'ok', candidates: [] };
    },
  }));
}

test('526 真实 SQLite 重开：批次列表、pending 未完区与同目录接管同一批次', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-reopen-'));
  for (const name of ['a.png', 'b.png', 'c.png']) fs.writeFileSync(path.join(dir, name), Buffer.from(name));
  const dbPath = path.join(dir, 'state.db');

  let db = new DatabaseSync(dbPath);
  t.after(() => {
    try { db.close(); } catch { /* 已关闭 */ }
    fs.rmSync(dir, { recursive: true, force: true });
  });
  migrate(db);
  let domain = createMiscSearchDomain({
    db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 1000, sources: sources(),
  });
  const first = domain.createBatch({ root: dir });
  await domain.advance({ batchId: first.batchId, limit: 1 });
  assert.equal(domain.read({ batchId: first.batchId }).counts.pending, 2);
  db.close();

  db = new DatabaseSync(dbPath);
  domain = createMiscSearchDomain({
    db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 2000, sources: sources(),
  });

  const listed = domain.list();
  assert.equal(listed.batches.length, 1, '重开后能发现未关闭批次');
  assert.equal(listed.batches[0].batchId, first.batchId);
  assert.deepEqual(listed.batches[0].counts, { pending: 2, verified: 0, no_match: 1, conflict: 0, failed: 0 });

  const read = domain.read({ batchId: first.batchId });
  assert.deepEqual(read.pending.map((image) => image.relPath), ['b.png', 'c.png'], 'pending 未完项可继续处理');
  assert.equal(read.groups.length, 0);

  const again = domain.createBatch({ root: dir });
  assert.equal(again.batchId, first.batchId, '同目录再开接管旧批次，旧 pending 不再不可达');
  assert.equal(again.reused, true);
  assert.equal(domain.list().batches.length, 1);
});
