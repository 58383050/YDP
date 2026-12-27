// 1070：正式下载无单张/整队手动暂停取消；合法未完成任务中断后恢复，失败继续重试。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';

test('1070 未完成与失败任务重启后恢复，已完成不重下，且无暂停取消入口', async (t) => {
  const started = [];
  const f = downloadFixture(t, {
    transfer: (task) =>
      new Promise((resolve, reject) => {
        started.push({ task, resolve, reject });
      }),
  });
  const routes = [
    'POST /api/download/request',
    'POST /api/download/stop',
    'GET /api/download/panel',
    'GET /api/download/history',
  ];
  assert.deepEqual(
    createDownloadRoutes({ service: f.service }).map((route) => `${route.method} ${route.path}`),
    routes,
  );
  assert.equal(f.service.pause, undefined);
  assert.equal(f.service.cancel, undefined);

  f.service.start();
  const done = await f.controls.request(request());
  await tick();
  started[0].resolve({ bytes: Buffer.from([1]) });
  await tick();
  await tick();
  assert.equal(f.repo.getTask(done.task.id).status, 'completed');

  f.controls.stop();
  const interrupted = await f.controls.request(
    request({ workId: 7001, targetRelPath: '画师甲/7001 p0 画师甲.jpg' }),
  );
  const failed = await f.controls.request(
    request({ workId: 7002, targetRelPath: '画师甲/7002 p0 画师甲.jpg' }),
  );
  f.repo.markRunning(interrupted.task.id, f.clock());
  f.repo.markRunning(failed.task.id, f.clock());
  f.repo.recordFailure(failed.task.id, f.clock());

  const restarted = f.restart({ runEpoch: 2 });
  restarted.controls.resume();
  restarted.start();
  await tick();
  assert.deepEqual(
    [...new Set(started.slice(1).map(({ task }) => task.id))].sort((a, b) => a - b),
    [interrupted.task.id, failed.task.id].sort((a, b) => a - b),
    '恢复 interrupted/failed，且不重下 completed',
  );
  assert.equal(started.filter(({ task }) => task.id === done.task.id).length, 1);
  for (const current of started.slice(1)) {
    current.resolve({ bytes: Buffer.from([2]) });
  }
  await tick();
  await tick();
  assert.equal(f.repo.getTask(interrupted.task.id).status, 'completed');
  assert.equal(f.repo.getTask(failed.task.id).status, 'completed');
});
