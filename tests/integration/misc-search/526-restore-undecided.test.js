// B09 整改 r6b（G-CAND-547 第 1、3 段）：真实服务进程重启验证恢复列表与不重查语义。
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startServer } from '../../helpers/server-contract.mjs';
import { resumableBatchOf } from '../../../src/web/misc-search/page-restore.js';

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function tempRoot(t, names) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-restore-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const name of names) fs.writeFileSync(path.join(dir, name), Buffer.from(name));
  return dir;
}

test('526 恢复：只剩 no_match／conflict 的批次重启后进入可恢复列表，推进不再发查询', async (t) => {
  const dir = tempRoot(t, ['a.png', 'b.png']);
  const srv = await startServer(null, { prefix: 'r275-misc-r6b-1-' });
  try {
    const { batchId } = (await srv.request('POST', '/api/misc-search/batches', { root: dir })).body;
    const db1 = srv.openDb();
    fs.mkdirSync(path.join(dir, 'not found'), { recursive: true });
    fs.renameSync(path.join(dir, 'a.png'), path.join(dir, 'not found', 'a.png'));
    db1.prepare("UPDATE misc_search_image SET status = 'no_match', rel_path = 'not found/a.png', content_sha256 = ? WHERE batch_id = ? AND rel_path = 'a.png'")
      .run(sha256(Buffer.from('a.png')), batchId);
    db1.prepare("UPDATE misc_search_image SET status = 'conflict', content_sha256 = ? WHERE batch_id = ? AND rel_path = 'b.png'")
      .run(sha256(Buffer.from('b.png')), batchId);
    db1.close();

    assert.deepEqual((await srv.request('POST', `/api/misc-search/batches/${batchId}/close`)).body, {
      batchId, removed: 0, remaining: 2, batchKept: true,
    });

    await srv.restart();
    const listed = (await srv.request('GET', '/api/misc-search/batches')).body.batches;
    assert.equal(listed.length, 1);
    assert.equal(listed[0].canRestore, true);
    assert.equal(listed[0].canContinue, false);
    assert.equal(resumableBatchOf(listed)?.batchId, batchId);

    const resumed = (await srv.request('POST', `/api/misc-search/batches/${batchId}/advance`, { limit: 10 })).body;
    assert.equal(resumed.processed, 0, '没有可查的图：推进不空转造查询');
    const after = (await srv.request('GET', `/api/misc-search/batches/${batchId}`)).body;
    assert.deepEqual(after.counts, { pending: 0, verified: 0, no_match: 1, conflict: 1, failed: 0 });
    assert.deepEqual(after.unknown.map((image) => image.relPath), ['not found/a.png']);
    assert.deepEqual(after.conflict.map((image) => image.relPath), ['b.png']);
  } finally {
    await srv.cleanup();
  }
});

test('526 恢复：恢复后的批次能继续推进 pending，且不重查既有的 no_match／conflict', async (t) => {
  const dir = tempRoot(t, ['a.png', 'b.png', 'c.png']);
  const srv = await startServer(null, { prefix: 'r275-misc-r6b-2-' });
  try {
    const { batchId } = (await srv.request('POST', '/api/misc-search/batches', { root: dir })).body;
    const db1 = srv.openDb();
    fs.mkdirSync(path.join(dir, 'not found'), { recursive: true });
    fs.renameSync(path.join(dir, 'a.png'), path.join(dir, 'not found', 'a.png'));
    db1.prepare("UPDATE misc_search_image SET status = 'no_match', rel_path = 'not found/a.png', content_sha256 = ? WHERE batch_id = ? AND rel_path = 'a.png'")
      .run(sha256(Buffer.from('a.png')), batchId);
    db1.prepare("UPDATE misc_search_image SET status = 'conflict', content_sha256 = ? WHERE batch_id = ? AND rel_path = 'b.png'")
      .run(sha256(Buffer.from('b.png')), batchId);
    db1.close();

    assert.deepEqual((await srv.request('POST', `/api/misc-search/batches/${batchId}/close`)).body, {
      batchId, removed: 0, remaining: 3, batchKept: true,
    });

    await srv.restart();
    const restored = resumableBatchOf((await srv.request('GET', '/api/misc-search/batches')).body.batches);
    assert.equal(restored?.batchId, batchId);

    const resumed = (await srv.request('POST', `/api/misc-search/batches/${batchId}/advance`, { limit: 10 })).body;
    assert.equal(resumed.processed, 1, '只推进仍未处理的 c.png');
    assert.equal(resumed.counts.pending, 0);
    assert.equal(resumed.counts.no_match, 1);
    assert.equal(resumed.counts.conflict, 1);
  } finally {
    await srv.cleanup();
  }
});
