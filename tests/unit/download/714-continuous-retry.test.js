// 714：无手动暂停/取消；失败持续自动重试，任务持续运行。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';

test('714 失败自动重试且无暂停/取消公开面', async (t) => {
  const f = downloadFixture(t, { transfer: async () => Promise.reject(new Error('boom')) });
  assert.equal(f.service.pause, undefined);
  assert.equal(f.service.cancel, undefined);
  f.service.start();
  const { task } = await f.controls.request(request());
  await tick();
  await tick();
  assert.ok(f.repo.getTask(task.id).attempts >= 1, '首次失败已计数');
  for (let i = 0; i < 3; i += 1) {
    await f.schedule.flush();
  }
  const after = f.repo.getTask(task.id);
  assert.ok(after.attempts >= 3, `持续重试 attempts=${after.attempts}`);
  assert.ok(['pending', 'running', 'failed'].includes(after.status));
  assert.equal(f.service.stopOnFailure, undefined, '无失败即停入口');
});
