// 708 下载准入与执行器边界：HTTP 公开面只暴露 request/stop/panel/history，不暴露内部控制面或批量入口。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-708-' });

test('708 下载 HTTP 公开面不含 start/wake/retryDeferred 等内部执行器控制面', async () => {
  const srv = getServer();

  const panel = await srv.request('GET', '/api/download/panel');
  assert.equal(panel.status, 200);
  assert.deepEqual(Object.keys(panel.body).sort(), ['badge', 'history', 'running']);

  const history = await srv.request('GET', '/api/download/history');
  assert.equal(history.status, 200);
  assert.ok(Array.isArray(history.body.items));

  const badStop = await srv.request('POST', '/api/download/stop', { taskId: 0 });
  assert.equal(badStop.status, 400);
  assert.match(badStop.text, /invalid_task_id/);

  const batchReq = await srv.request('POST', '/api/download/request', { items: [{ workId: 1 }] });
  assert.equal(batchReq.status, 400);
  assert.match(batchReq.text, /batch_not_supported/);

  for (const [method, urlPath] of [
    ['POST', '/api/download/start'],
    ['POST', '/api/download/wake'],
    ['POST', '/api/download/runner/start'],
    ['POST', '/api/download/worker/start'],
    ['POST', '/api/download/retry-deferred'],
    ['POST', '/api/download/retryDeferred'],
  ]) {
    const res = await srv.request(method, urlPath, {});
    assert.ok(res.status === 404 || res.status === 405, `禁止暴露内部执行器控制面：${method} ${urlPath}`);
  }
});
