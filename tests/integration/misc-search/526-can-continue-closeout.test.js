// B09 整改 r5b（N2 / G-CAND-547 第 3 段）：真实服务进程重启。
// 批次只剩 no_match 时 canContinue 为假；仍有 pending 时为真且推进后可收尾。
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startServer } from '../../helpers/server-contract.mjs';

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function tempRoot(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-n2-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const name of ['a.png', 'b.png', 'c.png']) fs.writeFileSync(path.join(dir, name), Buffer.from(name));
  return dir;
}

test('526 收尾：重启后只剩 no_match 的批次不可继续，点继续不再空转', async (t) => {
  const dir = tempRoot(t);
  const srv = await startServer(null, { prefix: 'r275-misc-n2-srv1-' });
  try {
    const { batchId } = (await srv.request('POST', '/api/misc-search/batches', { root: dir })).body;
    const db1 = srv.openDb();
    for (const name of ['a.png', 'b.png', 'c.png']) {
      db1.prepare("UPDATE misc_search_image SET status = 'no_match', content_sha256 = ? WHERE batch_id = ? AND rel_path = ?")
        .run(sha256(Buffer.from(name)), batchId, name);
    }
    db1.close();

    await srv.restart();
    const read = (await srv.request('GET', `/api/misc-search/batches/${batchId}`)).body;
    assert.deepEqual(read.counts, { pending: 0, verified: 0, no_match: 3, conflict: 0, failed: 0 });
    assert.equal(read.canContinue, false, 'no_match 是已判定结果，不是待办');

    const listed = (await srv.request('GET', '/api/misc-search/batches')).body.batches;
    assert.equal(listed.length, 1);
    assert.equal(listed[0].canContinue, false, '批次发现面与服务端读面交出同一判定');

    const adv = (await srv.request('POST', `/api/misc-search/batches/${batchId}/advance`, { limit: 10 })).body;
    assert.equal(adv.processed, 0);
  } finally {
    await srv.cleanup();
  }
});

test('526 收尾：重启后仍有待办时 canContinue 为真，推进后如实反映状态', async (t) => {
  const dir = tempRoot(t);
  const srv = await startServer(null, { prefix: 'r275-misc-n2-srv2-' });
  try {
    const { batchId } = (await srv.request('POST', '/api/misc-search/batches', { root: dir })).body;
    const db1 = srv.openDb();
    db1.prepare("UPDATE misc_search_image SET status = 'no_match', content_sha256 = ? WHERE batch_id = ? AND rel_path = 'a.png'")
      .run(sha256(Buffer.from('a.png')), batchId);
    db1.close();

    await srv.restart();
    const before = (await srv.request('GET', `/api/misc-search/batches/${batchId}`)).body;
    assert.equal(before.canContinue, true);
    assert.equal(before.counts.pending, 2);

    const resumed = (await srv.request('POST', `/api/misc-search/batches/${batchId}/advance`, { limit: 10 })).body;
    assert.equal(resumed.processed, 2, '仍有真实待办：继续能推进，不是空转');
    assert.equal(resumed.counts.pending, 0);
    assert.equal(resumed.counts.no_match, 1);
  } finally {
    await srv.cleanup();
  }
});
