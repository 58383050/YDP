// 712：不增设批量下载，保留按单张点击下载。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request } from './_fixture.js';

test('712 批量请求被拒绝且不落任何任务，单张请求仍可用', async (t) => {
  const f = downloadFixture(t);
  const batch = await f.service.requestCard({
    items: [request(), request({ workId: 2 })],
  });
  assert.equal(batch.created, false);
  assert.equal(batch.reason, 'batch_not_supported');
  assert.equal(f.repo.listTasks().length, 0);
  assert.equal(f.service.requestMany, undefined, '无批量下载公开面');

  const single = await f.controls.request(request());
  assert.equal(single.created, true);
  assert.equal(f.repo.listTasks().length, 1);
});
