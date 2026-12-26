// B09 整改 r10（seq 526 / G-CAND-547 第 1、3 段）：恢复页已预填目录，点「开始反查」复用同一批次时
// 必须继续沿用恢复范围；上会话已决行不得因同批接管回到页面。
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startServer } from '../../helpers/server-contract.mjs';

const PAGE = fs.readFileSync(
  new URL('../../../src/web/misc-search/MiscSearchPage.vue', import.meta.url), 'utf8',
);
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function startBatchMethods() {
  const start = PAGE.indexOf('    startBatch() {');
  const end = PAGE.indexOf('    refresh(batchId');
  assert.ok(start >= 0 && end > start, 'startBatch 仍在页面里');
  return Function('createBatch', `return ({${PAGE.slice(start, end)}});`);
}

test('526 同批接管：复用恢复批次时保留恢复范围，不重放上一会话已决行', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-r10-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'a.png'), Buffer.from('a'));
  fs.writeFileSync(path.join(dir, 'b.png'), Buffer.from('b'));

  const srv = await startServer(null, { prefix: 'r275-misc-r10-srv-' });
  try {
    const { batchId } = (await srv.request('POST', '/api/misc-search/batches', { root: dir })).body;
    const db1 = srv.openDb();
    db1.prepare(
      "UPDATE misc_search_image SET status = 'verified', content_sha256 = ?, verified_source_id = 'yande', verified_artist_id = 'a-a.png', verified_artist_name = 'A', original_url = 'https://yande.re/post/show/a.png' WHERE batch_id = ? AND rel_path = 'a.png'",
    ).run(sha256(Buffer.from('a')), batchId);
    db1.close();

    await srv.restart();
    const restored = (await srv.request('GET', `/api/misc-search/batches/${batchId}?restore=1`)).body;
    assert.deepEqual(restored.pending.map((image) => image.relPath), ['b.png']);
    const again = (await srv.request('POST', '/api/misc-search/batches', { root: dir })).body;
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
      async refresh(id, options) {
        calls.push({ id, options });
        const qs = options?.restore ? `?restore=1&scope=${(options.scope ?? []).join(',')}` : '';
        const payload = (await srv.request('GET', `/api/misc-search/batches/${id}${qs}`)).body;
        this.data = payload;
        this.restoreScope = options?.restore ? payload.scope : null;
        shown.push([...payload.groups.flatMap((g) => g.images), ...payload.pending].map((image) => image.relPath));
        return payload;
      },
    };
    await methods.startBatch.call(vm);
    assert.deepEqual(calls[0].options, { restore: true, scope: restored.scope }, '同批接管沿用恢复范围');
    assert.deepEqual(shown, [['b.png']], 'a.png 未经本会话查询不得重现');
  } finally {
    await srv.cleanup();
  }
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
