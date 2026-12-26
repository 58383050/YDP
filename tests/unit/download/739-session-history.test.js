// 739：面板成功历史只显示本次运行完成项；重启清空面板显示但保留文件、已下载状态与持久记录。
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';
import { createDownloadRoutes } from '../../../src/server/download/routes.js';

async function until(done) {
  for (let i = 0; i < 500 && !done(); i += 1) await tick();
}

test('739 面板历史仅本次运行；重启恢复任务成功后计入本次历史，持久记录与文件不动', async (t) => {
  let resumeOk = false;
  const f = downloadFixture(t, {
    transfer: async (task) => {
      if (task.url.includes('/resume') && !resumeOk) throw new Error('offline');
      return { bytes: Buffer.from([7, 7]) };
    },
  });

  f.service.start();
  const old = await f.controls.request(
    request({ workId: 9001, targetRelPath: '画师甲/9001 p0 画师甲.jpg', url: 'https://example.test/old.jpg' }),
  );
  await until(() => f.repo.getTask(old.task.id).status === 'completed');
  assert.deepEqual(f.service.panel().history.map((row) => row.id), [old.task.id]);
  f.controls.stop();

  const resumed = await f.controls.request(
    request({
      workId: 9002,
      targetRelPath: '画师甲/9002 p0 画师甲.jpg',
      url: 'https://example.test/resume.jpg',
    }),
  );
  assert.equal(f.repo.getTask(resumed.task.id).status, 'pending');

  const restarted = f.restart({ runEpoch: 2 });
  const before = restarted.panel();
  assert.equal(before.history.length, 0, '重启后面板不展示上一次运行完成项');
  assert.deepEqual(before.running.map((row) => row.id), [resumed.task.id], '未完成任务继续显示为当前任务');
  assert.equal(restarted.history().length, 1, '持久下载记录保留');
  assert.equal(
    fs.existsSync(path.join(f.libraryRoot, '画师甲/9001 p0 画师甲.jpg')),
    true,
    '本地已保存原图保留',
  );

  resumeOk = true;
  restarted.controls.resume();
  restarted.start();
  await until(() => f.repo.getTask(resumed.task.id).status === 'completed');
  const after = restarted.panel();
  assert.deepEqual(after.history.map((row) => row.id), [resumed.task.id], '本次恢复成功计入本次历史');
  assert.equal(f.repo.getTask(resumed.task.id).run_epoch, 2);
  assert.equal(restarted.history().length, 2);

  const routes = createDownloadRoutes({ service: restarted });
  assert.deepEqual(
    routes.map((route) => `${route.method} ${route.path}`),
    [
      'POST /api/download/request',
      'POST /api/download/stop',
      'GET /api/download/panel',
      'GET /api/download/history',
    ],
  );
  assert.equal(routes.some((route) => /clear|delete/i.test(route.path)), false, '无清空按钮或额外历史页');
});
