// 732：正式下载在后台继续，请求不被取件阻塞；任意时刻都能从既有面板查看进度。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';

test('732 取件未结束时请求已返回，后台继续且可在任意时刻查进度', async (t) => {
  const f = downloadFixture(t);
  f.service.start();

  const first = await f.controls.request(request());
  assert.equal(first.created, true);
  assert.equal(f.transfers.length, 1, '取件已在后台发出');
  assert.equal(f.repo.getTask(first.task.id).status, 'running', '请求返回时任务已在后台运行');

  const during = f.service.panel();
  assert.equal(during.running.length, 1, '取件未结束时进度即可见');
  assert.deepEqual(during.running.map((row) => row.status), ['running']);
  assert.equal(during.badge.running, 1);

  const second = await f.controls.request(
    request({
      workId: 150385156,
      url: 'https://example.test/150385156.jpg',
      targetRelPath: '画师甲/150385156 p0 画师甲.jpg',
    }),
  );
  assert.equal(second.created, true, '前一张未完成时仍可继续接单');
  assert.equal(f.transfers.length, 2);
  assert.deepEqual(f.service.panel().running.map((row) => row.id), [first.task.id, second.task.id]);

  f.transfers.find((x) => x.task.id === first.task.id).resolve({ bytes: Buffer.from([1, 2, 3]) });
  await tick();
  await tick();
  assert.equal(f.repo.getTask(first.task.id).status, 'completed');
  const afterFirst = f.service.panel();
  assert.equal(afterFirst.badge.completed, 1, '完成一张即反映一张，不等全部结束');
  assert.deepEqual(afterFirst.running.map((row) => row.id), [second.task.id], '另一张仍在后台运行');
});
