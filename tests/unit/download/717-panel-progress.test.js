// 717：状态角标与可展开任务面板；失败任务留在面板并自动重试。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';

test('717 进度面板带角标、可展开，失败任务保留并自动重试', async (t) => {
  let fail = true;
  const f = downloadFixture(t, {
    transfer: async () => {
      if (fail) throw new Error('network');
      return { bytes: Buffer.from([5, 5, 5]) };
    },
  });
  f.service.start();
  const { task } = await f.controls.request(request());
  await tick();
  await tick();
  const panel = f.service.panel();
  assert.equal(panel.badge.failed, 1);
  assert.equal(panel.running.length, 1);
  assert.equal(panel.running[0].id, task.id);
  assert.equal(panel.running[0].status, 'failed');
  assert.ok(panel.running[0].attempts >= 1);

  fail = false;
  await f.schedule.flush();
  await tick();
  await tick();
  const after = f.service.panel();
  assert.equal(after.badge.failed, 0);
  assert.equal(after.badge.completed, 1);
  assert.equal(after.history.length, 1, '完成后进入本次运行历史');
});
