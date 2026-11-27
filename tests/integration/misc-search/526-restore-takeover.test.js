// B09 整改 r10（seq 526 / G-CAND-547 第 1、3 段）：恢复页已预填目录，点「开始反查」复用同一批次时
// 必须继续沿用恢复范围；上会话已决行不得因同批接管回到页面。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createMiscSearchDomain } from '../../../src/server/wiring/misc-search.js';

const PAGE = fs.readFileSync(
  new URL('../../../src/web/misc-search/MiscSearchPage.vue', import.meta.url), 'utf8',
);

function startBatchMethods() {
  const start = PAGE.indexOf('    startBatch() {');
  const end = PAGE.indexOf('    refresh(batchId');
  assert.ok(start >= 0 && end > start, 'startBatch 仍在页面里');
  return Function('createBatch', `return ({${PAGE.slice(start, end)}});`);
}

function sources() {
  return ['yande', 'iqdb', 'saucenao'].map((id) => ({
    id,
    async query(image) {
      if (id !== 'yande') return { sourceId: id, status: 'ok', candidates: [] };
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-r10-'));
  t.after(() => {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* 句柄未释放 */ }
  });
  for (const [name, body] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), Buffer.from(body));
  return dir;
}

function openDomain(dbPath) {
  const db = new DatabaseSync(dbPath);
  migrate(db);
  return {
    db,
    domain: createMiscSearchDomain({
      db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 5000, sources: sources(),
    }),
  };
}

test('526 同批接管：复用恢复批次时保留恢复范围，不重放上一会话已决行', async (t) => {
  const dir = tempRoot(t, { 'a.png': 'a', 'b.png': 'b' });
  const dbPath = path.join(dir, 'state.db');
  let session = openDomain(dbPath);
  t.after(() => {
    try { session.db.close(); } catch { /* 已关闭 */ }
  });

  const { batchId } = session.domain.createBatch({ root: dir });
  await session.domain.advance({ batchId, limit: 1 });
  session.db.close();

  session = openDomain(dbPath);
  const restored = session.domain.read({ batchId, restore: true });
  assert.deepEqual(restored.pending.map((image) => image.relPath), ['b.png']);
  const again = session.domain.createBatch({ root: dir });
  assert.equal(again.reused, true, '同目录开放批次被接管');
  assert.equal(again.batchId, batchId, '接管的是同一个批次');

  const methods = startBatchMethods()(async () => ({ ...again, total: 2 }));
  const calls = [];
  const shown = [];
  const vm = {
    root: dir,
    data: restored,
    restoreScope: restored.scope,
    selected: null,
    openKeys: [],
    disputeNote: '',
    run(task) { return task(); },
    refresh(id, options) {
      calls.push({ id, options });
      const payload = session.domain.read({ batchId: id, restore: options?.restore, scope: options?.scope });
      this.data = payload;
      this.restoreScope = options?.restore ? payload.scope : null;
      shown.push([...payload.groups.flatMap((g) => g.images), ...payload.pending].map((image) => image.relPath));
      return Promise.resolve(payload);
    },
  };
  await methods.startBatch.call(vm);
  assert.deepEqual(calls[0].options, { restore: true, scope: restored.scope }, '同批接管沿用恢复范围');
  assert.deepEqual(shown, [['b.png']], 'a.png 未经本会话查询不得重现');
});

test('526 同批接管：复用其它批次或新建批次仍回完整结果页', async () => {
  const methods = startBatchMethods()(async () => ({ batchId: 9, reused: true, total: 1 }));
  const calls = [];
  const vm = {
    root: 'C:/misc',
    data: { batchId: 2 },
    restoreScope: [5],
    selected: null,
    openKeys: [],
    disputeNote: '',
    run(task) { return task(); },
    refresh(id, options) { calls.push({ id, options }); return Promise.resolve(null); },
  };
  await methods.startBatch.call(vm);
  assert.deepEqual(calls, [{ id: 9, options: undefined }]);
});
