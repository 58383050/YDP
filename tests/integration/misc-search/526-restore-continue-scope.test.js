// B09 整改 r9（seq 526 / G-CAND-547 第 1、3 段）：从恢复页「继续反查」后，
// 页面仍局限在本次恢复范围与本会话新推进的结果，不重放上一会话的已决行。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createMiscSearchDomain } from '../../../src/server/wiring/misc-search.js';
import { createMiscSearchRoutes } from '../../../src/server/misc-search/routes.js';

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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-r9-'));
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
      db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 3000, sources: sources(),
    }),
  };
}

test('526 续跑：恢复范围与本会话新增结果之外的行不再回读', async (t) => {
  const dir = tempRoot(t, { 'a.png': 'a', 'b.png': 'b' });
  const dbPath = path.join(dir, 'state.db');
  let session = openDomain(dbPath);
  t.after(() => {
    try { session.db.close(); } catch { /* 已关闭 */ }
  });

  const { batchId } = session.domain.createBatch({ root: dir });
  assert.equal((await session.domain.advance({ batchId, limit: 1 })).processed, 1, '上一会话已决 a.png');
  session.domain.close({ batchId });
  session.db.close();

  session = openDomain(dbPath);
  const resumed = session.domain.read({ batchId, restore: true });
  assert.deepEqual(resumed.pending.map((image) => image.relPath), ['b.png'], '恢复范围只含未决');
  const scope = resumed.scope;
  assert.deepEqual(scope, resumed.pending.map((image) => image.imageId), '恢复读面交出本次范围');

  const advanced = await session.domain.advance({ batchId, limit: 10 });
  assert.equal(advanced.processed, 1);
  assert.deepEqual(advanced.touchedImageIds, resumed.pending.map((image) => image.imageId),
    '推进结果交出本会话处理的图 id');

  const readRoute = createMiscSearchRoutes({ miscSearch: session.domain })
    .find((route) => route.method === 'GET' && route.path === '/api/misc-search/batches/:id');
  const continued = await readRoute.handler({
    params: { id: String(batchId) },
    query: new URLSearchParams(`restore=1&scope=${scope.join(',')}`),
  });
  const shown = [
    ...continued.groups.flatMap((group) => group.images),
    ...continued.pending,
    ...continued.unknown,
    ...continued.conflict,
    ...continued.failed,
  ].map((image) => image.relPath);
  assert.deepEqual(shown, ['b.png'], '续跑后只显示本会话推进的 b.png，不重放上一会话的 a.png');
  assert.equal(continued.counts.verified, 1, 'b.png 已在本会话核实');

  const idle = await session.domain.advance({ batchId, limit: 10 });
  assert.equal(idle.processed, 0);
  assert.deepEqual(idle.touchedImageIds, [], '零处理的成功载荷仍交数组，页面无需缺省回退');
});
