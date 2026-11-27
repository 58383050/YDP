// 723：重复点击同一图片的 HTTP 请求沿用既有任务（200），不新建任务行。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHandler } from '../../../src/server/http.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';
import { downloadIntegrationFixture } from './_fixture.js';
import { listenFree } from '../_listen.js';

const SINGLE = {
  workId: 144510338,
  pageKey: 'p0',
};

test('723 重复 POST 返回同一任务且只落一行，不同页各自建任务', async (t) => {
  const f = downloadIntegrationFixture(t);
  const server = http.createServer(
    createHandler({ routes: createDownloadRoutes({ service: f.service }), staticRoot: null }),
  );
  const port = await listenFree(server);
  t.after(() => server.close());
  const post = (body) =>
    fetch(`http://127.0.0.1:${port}/api/download/request`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

  const first = await post(SINGLE);
  assert.equal(first.status, 200);
  const created = await first.json();
  const again = await post(SINGLE);
  assert.equal(again.status, 200, '重复点击不是错误');
  const reused = await again.json();
  assert.equal(reused.created, false);
  assert.equal(reused.task.id, created.task.id);
  assert.equal(f.repo.listTasks().length, 1);

  const page1 = await post({ ...SINGLE, pageKey: 'p1' });
  assert.equal(page1.status, 200);
  assert.equal(f.repo.listTasks().length, 2);
});
