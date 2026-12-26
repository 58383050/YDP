// B09 整改 r8（seq 526 / G-CAND-547 第 1、3 段）：真实服务进程重启跨会话恢复语义。
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startServer } from '../../helpers/server-contract.mjs';
import { resumableBatchOf } from '../../../src/web/misc-search/page-restore.js';

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function tempRoot(t, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-r8-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const [name, body] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), Buffer.from(body));
  return dir;
}

test('526 恢复读面：混合 open 批次只恢复未决行，不重放已核实分组', async (t) => {
  const dir = tempRoot(t, { 'a.png': 'a', 'b.png': 'b' });
  const srv = await startServer(null, { prefix: 'r275-misc-r8-srv1-' });
  try {
    const { batchId } = (await srv.request('POST', '/api/misc-search/batches', { root: dir })).body;
    const db1 = srv.openDb();
    db1.prepare(
      "UPDATE misc_search_image SET status = 'verified', content_sha256 = ?, verified_source_id = 'yande', verified_artist_id = 'a-a.png', verified_artist_name = 'A', original_url = 'https://yande.re/post/show/a.png' WHERE batch_id = ? AND rel_path = 'a.png'",
    ).run(sha256(Buffer.from('a')), batchId);
    db1.close();

    await srv.restart();
    const listed = (await srv.request('GET', '/api/misc-search/batches')).body.batches;
    assert.equal(listed[0].canRestore, true);
    const full = (await srv.request('GET', `/api/misc-search/batches/${batchId}`)).body;
    assert.equal(full.counts.verified, 1, '普通读面仍是完整结果页');
    assert.equal(full.groups.length, 1);

    const resumed = (await srv.request('GET', `/api/misc-search/batches/${batchId}?restore=1`)).body;
    assert.equal(resumed.counts.verified, 0, '恢复读面不重放已核实行');
    assert.deepEqual(resumed.groups, []);
    assert.equal(resumed.counts.pending, 1);
    assert.deepEqual(resumed.pending.map((image) => image.relPath), ['b.png']);
  } finally {
    await srv.cleanup();
  }
});

test('526 恢复：文件回来的 failed(file_missing) 批次仍在恢复入口里', async (t) => {
  const dir = tempRoot(t, { 'a.png': 'keep' });
  const srv = await startServer(null, { prefix: 'r275-misc-r8-srv2-' });
  try {
    const { batchId } = (await srv.request('POST', '/api/misc-search/batches', { root: dir })).body;
    fs.rmSync(path.join(dir, 'a.png'));
    const missing = (await srv.request('POST', `/api/misc-search/batches/${batchId}/advance`, { limit: 10 })).body;
    assert.equal(missing.processed, 0);
    await srv.request('POST', `/api/misc-search/batches/${batchId}/close`);

    fs.writeFileSync(path.join(dir, 'a.png'), Buffer.from('keep'));
    await srv.restart();

    const listed = (await srv.request('GET', '/api/misc-search/batches')).body.batches;
    assert.equal(listed[0].status, 'closed');
    assert.equal(listed[0].canContinue, true, '文件回来＝仍有查询活');
    assert.equal(listed[0].canRestore, true, '可继续的未完任务不得从恢复入口消失');
    assert.equal(resumableBatchOf(listed)?.batchId, batchId, '页面选批入口能选中它');

    const resumed = (await srv.request('GET', `/api/misc-search/batches/${batchId}?restore=1`)).body;
    assert.equal(resumed.counts.failed, 1, '恢复读面交出这条待重判的失败行');
    assert.deepEqual(resumed.failed.map((image) => image.relPath), ['a.png']);
  } finally {
    await srv.cleanup();
  }
});

test('526 恢复：文件仍不在的 failed(file_missing) 不算未完任务，不新增保留义务', async (t) => {
  const dir = tempRoot(t, { 'a.png': 'gone' });
  const srv = await startServer(null, { prefix: 'r275-misc-r8-srv3-' });
  try {
    const { batchId } = (await srv.request('POST', '/api/misc-search/batches', { root: dir })).body;
    fs.rmSync(path.join(dir, 'a.png'));
    await srv.request('POST', `/api/misc-search/batches/${batchId}/advance`, { limit: 10 });
    await srv.request('POST', `/api/misc-search/batches/${batchId}/close`);

    const listed = (await srv.request('GET', '/api/misc-search/batches')).body.batches;
    assert.equal(listed[0].canContinue, false);
    assert.equal(listed[0].canRestore, false, 'G547 原文未列举文件不存在，不推断保留');
  } finally {
    await srv.cleanup();
  }
});
