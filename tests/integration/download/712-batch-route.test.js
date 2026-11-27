// 712：HTTP 面不提供批量下载，单张请求端点仍可用。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHandler } from '../../../src/server/http.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';
import { downloadIntegrationFixture } from './_fixture.js';
import { listenFree } from '../_listen.js';

test('712 POST 批量请求返回 400 且不落任务，单张点击建立任务', async (t) => {
  const f = downloadIntegrationFixture(t);
  const server = http.createServer(
    createHandler({ routes: createDownloadRoutes({ service: f.service }), staticRoot: null }),
  );
  const port = await listenFree(server);
  t.after(() => server.close());
  const base = `http://127.0.0.1:${port}`;
  const post = (body) =>
    fetch(`${base}/api/download/request`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

  const batch = await post({ items: [{ workId: 1 }, { workId: 2 }] });
  assert.equal(batch.status, 400);
  assert.equal((await batch.json()).error, 'batch_not_supported');
  assert.equal(f.repo.listTasks().length, 0);

  const single = await post({ workId: 144510338, pageKey: 'p0' });
  assert.equal(single.status, 200);
  assert.equal(f.repo.listTasks().length, 1);

  const pause = await fetch(`${base}/api/download/pause`, { method: 'POST' });
  assert.equal(pause.status, 404, '无手动暂停入口');
});
