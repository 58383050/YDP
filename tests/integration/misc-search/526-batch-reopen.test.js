// B09 整改 r3（F04）：真实服务进程重启，验证批次发现、pending 区与同目录接管。
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startServer } from '../../helpers/server-contract.mjs';

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

test('526 真实服务进程重启：批次列表、pending 未完区与同目录接管同一批次', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-reopen-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const name of ['a.png', 'b.png', 'c.png']) fs.writeFileSync(path.join(dir, name), Buffer.from(name));

  const srv = await startServer(null, { prefix: 'r275-misc-reopen-srv-' });
  try {
    const created = await srv.request('POST', '/api/misc-search/batches', { root: dir });
    assert.equal(created.status, 200);
    const batchId = created.body.batchId;

    // 模拟第一张已判 no_match，后两张保持 pending，然后重启真实服务进程。
    const db1 = srv.openDb();
    db1.prepare("UPDATE misc_search_image SET status = 'no_match', content_sha256 = ? WHERE batch_id = ? AND rel_path = 'a.png'")
      .run(sha256(Buffer.from('a.png')), batchId);
    db1.close();

    await srv.restart();

    const listed = (await srv.request('GET', '/api/misc-search/batches')).body;
    assert.equal(listed.batches.length, 1, '重启后能发现未关闭批次');
    assert.equal(listed.batches[0].batchId, batchId);
    assert.deepEqual(listed.batches[0].counts, { pending: 2, verified: 0, no_match: 1, conflict: 0, failed: 0 });

    const read = (await srv.request('GET', `/api/misc-search/batches/${batchId}`)).body;
    assert.deepEqual(read.pending.map((image) => image.relPath), ['b.png', 'c.png'], 'pending 未完项可继续处理');
    assert.equal(read.groups.length, 0);

    const again = (await srv.request('POST', '/api/misc-search/batches', { root: dir })).body;
    assert.equal(again.batchId, batchId, '同目录再开接管旧批次');
    assert.equal(again.reused, true);
    assert.equal((await srv.request('GET', '/api/misc-search/batches')).body.batches.length, 1);
  } finally {
    await srv.cleanup();
  }
});
