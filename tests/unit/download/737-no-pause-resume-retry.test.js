// 737：正式原图下载无手动暂停/取消；未完成任务重启恢复，失败持续自动重试，完成文件不重下。
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';

async function until(done) {
  for (let i = 0; i < 500 && !done(); i += 1) await tick();
}

test('737 无暂停取消入口；重启恢复未完成任务；失败自动重试；已完成不重下', async (t) => {
  const attempts = new Map();
  let offline = true;
  const f = downloadFixture(t, {
    transfer: async (task) => {
      const count = (attempts.get(task.id) ?? 0) + 1;
      attempts.set(task.id, count);
      if (task.work_id === 7003 && offline) throw new Error('offline');
      if (task.work_id === 7002 && count === 1) {
        throw new Error('temporary');
      }
      return { bytes: Buffer.from([1, 2, 3]) };
    },
  });

  const routes = createDownloadRoutes({ service: f.service });
  assert.deepEqual(
    routes.map((route) => `${route.method} ${route.path}`),
    [
      'POST /api/download/request',
      'POST /api/download/stop',
      'GET /api/download/panel',
      'GET /api/download/history',
    ],
    '单任务停止是新增入口',
  );
  assert.equal(routes.some((route) => /pause|cancel|abort/i.test(route.path)), false);
  assert.equal(f.service.pause, undefined);
  assert.equal(f.service.cancel, undefined);

  f.service.start();
  const done = await f.controls.request(
    request({ workId: 7001, targetRelPath: '画师甲/7001 p0 画师甲.jpg', url: 'https://example.test/done.jpg' }),
  );
  const flaky = await f.controls.request(
    request({ workId: 7002, targetRelPath: '画师甲/7002 p0 画师甲.jpg', url: 'https://example.test/flaky.jpg' }),
  );

  await until(() => f.repo.getTask(done.task.id).status === 'completed');
  await until(() => f.repo.getTask(flaky.task.id).status === 'failed');
  await f.schedule.flush();
  await until(() => f.repo.getTask(flaky.task.id).status === 'completed');
  assert.equal(attempts.get(flaky.task.id), 2, '失败后由自动重试再次执行');

  const unfinished = await f.controls.request(
    request({
      workId: 7003,
      targetRelPath: '画师甲/7003 p0 画师甲.jpg',
      url: 'https://example.test/unfinished.jpg',
    }),
  );
  await until(() => f.repo.getTask(unfinished.task.id).status === 'failed');
  const doneAttempts = attempts.get(done.task.id);

  f.controls.stop();
  offline = false;
  const restarted = f.restart({ runEpoch: 2 });
  restarted.controls.resume();
  restarted.start();
  await until(() => f.repo.getTask(unfinished.task.id).status === 'completed');

  assert.equal(attempts.get(unfinished.task.id), 2, '重启后恢复未完成任务');
  assert.equal(
    attempts.get(done.task.id),
    doneAttempts,
    '已完成任务重启后不重复下载',
  );
  assert.equal(
    fs.existsSync(path.join(f.libraryRoot, '画师甲/7001 p0 画师甲.jpg')),
    true,
    '已完成文件保留',
  );
});
