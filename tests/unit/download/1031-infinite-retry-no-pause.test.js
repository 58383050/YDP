// 1031：失败持续自动重试；无单图/整队暂停取消；已完成文件不重复下载。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';

async function until(done) {
  for (let i = 0; i < 500 && !done(); i += 1) await tick();
}

test('1031 失败无限自动重试，成功后不重下，且无暂停取消入口', async (t) => {
  let calls = 0;
  let offline = true;
  const f = downloadFixture(t, {
    transfer: async () => {
      calls += 1;
      if (offline) throw new Error('network_down');
      return { bytes: Buffer.from([4, 2]) };
    },
  });

  const routes = createDownloadRoutes({ service: f.service });
  assert.equal(routes.some((route) => /pause|cancel|abort/i.test(route.path)), false);
  assert.deepEqual(
    routes.map((route) => `${route.method} ${route.path}`),
    ['POST /api/download/request', 'POST /api/download/stop', 'GET /api/download/panel', 'GET /api/download/history'],
    '单任务停止是新增入口，整队暂停/取消仍不存在',
  );
  assert.equal(f.service.pause, undefined);
  assert.equal(f.service.cancel, undefined);
  assert.equal(f.service.stopOnFailure, undefined);

  f.service.start();
  const { task } = await f.controls.request(request());
  await until(() => f.repo.getTask(task.id).status === 'failed');
  for (let i = 0; i < 8 && f.repo.getTask(task.id).attempts < 40; i += 1) {
    await f.schedule.flush();
  }
  assert.ok(f.repo.getTask(task.id).attempts >= 40, '失败不设次数上限');
  assert.equal(f.repo.listTasks().length, 1, '重试复用同一任务行');

  offline = false;
  await f.schedule.flush();
  await until(() => f.repo.getTask(task.id).status === 'completed');
  const completedCalls = calls;
  assert.equal(completedCalls, f.repo.getTask(task.id).attempts + 1, '每次失败后自动重试一次');

  const again = await f.controls.request(request());
  assert.equal(again.created, false);
  assert.equal(again.reason, 'local_complete');
  await f.schedule.flush();
  assert.equal(calls, completedCalls, '成功文件不再发起取件');
});
