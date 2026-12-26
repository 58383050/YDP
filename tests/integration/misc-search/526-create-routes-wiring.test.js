import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startServer } from '../../helpers/server-contract.mjs';

// 526 装配（黑盒进程版）：全部 9 个杂图搜图端点经真实主服务进程暴露，不另开监听。
test('526 装配：杂图搜图端点经主服务进程暴露并可端到端访问', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-misc-wiring-' });
  const imgDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-dir-'));
  t.after(() => fs.rmSync(imgDir, { recursive: true, force: true }));
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGM4YaNxwkaDAUIBACNeBLHVZQG1AAAAAElFTkSuQmCC',
    'base64',
  );
  fs.writeFileSync(path.join(imgDir, 'sample.png'), png);

  assert.equal((await srv.request('GET', '/api/misc-search/folder')).status, 200);
  assert.equal((await srv.request('PUT', '/api/misc-search/folder', { root: imgDir })).status, 200);
  assert.equal((await srv.request('GET', '/api/misc-search/batches')).status, 200);

  const created = await srv.request('POST', '/api/misc-search/batches', { root: imgDir });
  assert.equal(created.status, 200);
  const batchId = created.body.batchId;
  assert.ok(Number.isInteger(batchId));

  const read = await srv.request('GET', `/api/misc-search/batches/${batchId}`);
  assert.equal(read.status, 200);
  const imageId = read.body.pending[0].imageId;

  const thumb = await srv.request('GET', `/api/misc-search/batches/${batchId}/images/${imageId}/thumb`);
  assert.equal(thumb.status, 200);
  assert.equal(thumb.headers.get('content-type'), 'image/png');
  assert.equal(thumb.buffer.equals(png), true);

  // advance 路由存在且接受空 limit（未接外部源不发网时验证端点装配可达，这里用非法 batchId 验校验）
  const badAdv = await srv.request('POST', '/api/misc-search/batches/999999/advance', { limit: 1 });
  assert.ok(badAdv.status === 404 || badAdv.status === 400);

  const closed = await srv.request('POST', `/api/misc-search/batches/${batchId}/close`);
  assert.equal(closed.status, 200);
  assert.equal(closed.body.batchId, batchId);

  assert.equal((await srv.request('DELETE', '/api/misc-search/folder')).status, 200);
});
