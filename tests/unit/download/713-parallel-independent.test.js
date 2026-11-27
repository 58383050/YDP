// 713：已有下载进行时仍可点其他图片，独立图片任务允许并行。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';

test('713 进行中仍可建第二个独立任务，两条同时运行', async (t) => {
  const f = downloadFixture(t);
  f.service.start();
  const a = await f.controls.request(request());
  const b = await f.controls.request(
    request({ workId: 150385156, targetRelPath: '画师甲/150385156 p0 画师甲.jpg' }),
  );
  assert.equal(a.created, true);
  assert.equal(b.created, true, '进行中不阻塞其他图片');
  await tick();
  assert.equal(f.transfers.length, 2);
  assert.equal(f.repo.getTask(a.task.id).status, 'running');
  assert.equal(f.repo.getTask(b.task.id).status, 'running');
  assert.deepEqual(
    [f.repo.getTask(a.task.id).status, f.repo.getTask(b.task.id).status],
    ['running', 'running'],
    '独立任务并行',
  );
});
