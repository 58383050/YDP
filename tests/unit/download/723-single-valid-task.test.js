// 723：同一图片（画师+作品+页）只允许一个有效正式下载任务，多次点击不建重复任务。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';

async function until(done) {
  for (let i = 0; i < 500 && !done(); i += 1) await tick();
}

test('723 重复点击沿用同一任务；同作品不同页各自建任务', async (t) => {
  const f = downloadFixture(t);
  const first = await f.controls.request(request());
  const second = await f.controls.request(request());
  assert.equal(first.created, true);
  assert.equal(second.created, false);
  assert.equal(second.reason, 'task_exists');
  assert.equal(second.task.id, first.task.id);
  assert.equal(f.repo.listTasks().length, 1, '不创建重复任务');

  const page1 = await f.controls.request(
    request({ pageIndex: 1, pageKey: 'p1', targetRelPath: '画师甲/144510338 p1 画师甲.jpg' }),
  );
  assert.equal(page1.created, true, '逐页独立单位');
  assert.equal(f.repo.listTasks().length, 2);
});

test('723 等待自动重试的失败任务仍是有效任务，不会重复建', async (t) => {
  let fail = true;
  const f = downloadFixture(t, {
    transfer: async () => {
      if (fail) throw new Error('network');
      return { bytes: Buffer.from([9]) };
    },
  });
  f.service.start();
  const first = await f.controls.request(request());
  await until(() => f.repo.getTask(first.task.id).status === 'failed');

  const again = await f.controls.request(request());
  assert.equal(again.created, false);
  assert.equal(again.task.id, first.task.id);
  assert.equal(f.repo.listTasks().length, 1);

  fail = false;
  await f.schedule.flush();
  await until(() => f.repo.getTask(first.task.id).status === 'completed');
  assert.equal(f.repo.getTask(first.task.id).status, 'completed');
});
