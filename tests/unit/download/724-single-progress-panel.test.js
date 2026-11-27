import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request } from './_fixture.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';

test('724 下载进度只复用既有可展开面板，不复制第二套进度控件或端点', async (t) => {
  const f = downloadFixture(t);
  const first = await f.controls.request(request());
  const second = await f.controls.request(
    request({ workId: 144510339, targetRelPath: '画师甲/144510339 p0 画师甲.jpg' }),
  );

  const panel = f.service.panel();
  assert.deepEqual(panel.running.map((row) => row.id), [first.task.id, second.task.id]);
  assert.deepEqual(panel.running.map((row) => row.status), ['pending', 'pending']);
  assert.deepEqual(panel.badge, { running: 2, failed: 0, completed: 0 });

  const publicProgressSurfaces = Object.keys(f.service).filter((key) => /progress|panel/.test(key));
  assert.deepEqual(publicProgressSurfaces, ['panel'], '进度读取面只有既有 panel');

  const progressRoutes = createDownloadRoutes({ service: f.service })
    .filter((route) => /progress|panel/.test(route.path))
    .map((route) => route.path);
  assert.deepEqual(progressRoutes, ['/api/download/panel'], '进度端点只有既有面板端点');
});
