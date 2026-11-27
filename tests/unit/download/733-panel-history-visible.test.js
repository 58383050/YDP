// 733：进行中/失败状态留在面板，成功项收进可展开历史；不删文件；历史仅列本次运行，管理历史持久。
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';

test('733 下载与失败保持可见，成功进可展开历史且不删文件，重启只清面板历史', async (t) => {
  const pending = [];
  const f = downloadFixture(t, {
    concurrency: 2,
    transfer: (task) => new Promise((resolve, reject) => pending.push({ task, resolve, reject })),
  });
  f.service.start();

  const okTask = await f.controls.request(request());
  const failTask = await f.controls.request(
    request({
      workId: 150385156,
      url: 'https://example.test/150385156.jpg',
      targetRelPath: '画师甲/150385156 p0 画师甲.jpg',
    }),
  );
  assert.equal(pending.length, 2);

  pending
    .find((x) => x.task.id === failTask.task.id)
    .reject(new Error('network_down'));
  await tick();
  await tick();

  const mixed = f.service.panel();
  assert.deepEqual(
    mixed.running.map((row) => [row.id, row.status]),
    [
      [okTask.task.id, 'running'],
      [failTask.task.id, 'failed'],
    ],
    '下载中与失败都留在面板可见',
  );
  assert.deepEqual(mixed.badge, { running: 1, failed: 1, completed: 0 });

  const payload = Buffer.from([4, 5, 6, 7]);
  pending.find((x) => x.task.id === okTask.task.id).resolve({ bytes: payload });
  await tick();
  await tick();

  const targetAbs = path.join(f.libraryRoot, okTask.task.target_rel_path);
  assert.deepEqual(fs.readFileSync(targetAbs), payload, '完成文件保留，不删');
  const done = f.service.panel();
  assert.deepEqual(done.history.map((row) => row.id), [okTask.task.id], '成功任务移入本次运行历史');
  assert.deepEqual(done.running.map((row) => row.id), [failTask.task.id], '失败任务继续留在面板');
  assert.deepEqual(done.badge, { running: 0, failed: 1, completed: 1 });
  assert.deepEqual(
    f.service.history().map((row) => row.id),
    [okTask.task.id],
    '管理下载历史持久保留',
  );

  const restarted = f.restart({ runEpoch: 2 });
  const after = restarted.panel();
  assert.equal(after.history.length, 0, '重启后面板不续列上次已完成条目');
  assert.deepEqual(after.running.map((row) => row.id), [failTask.task.id]);
  assert.deepEqual(
    restarted.history().map((row) => row.id),
    [okTask.task.id],
    '管理历史重启后仍可查',
  );
  assert.deepEqual(fs.readFileSync(targetAbs), payload, '重启后完成文件仍在');
});
