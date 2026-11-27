// 718：完成任务移出运行面板并保留历史；面板历史只显示本次运行，管理历史持久保留。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';

test('718 完成后移出运行面板、本次运行历史可见，重启后面板不续列但管理历史仍在', async (t) => {
  const f = downloadFixture(t, { transfer: async () => ({ bytes: Buffer.from([7, 7]) }) });
  f.service.start();
  const { task } = await f.controls.request(request());
  await tick();
  await tick();
  assert.equal(f.repo.getTask(task.id).status, 'completed');

  const panel = f.service.panel();
  assert.equal(panel.running.length, 0, '完成任务从运行面板整理出去');
  assert.deepEqual(
    panel.history.map((row) => row.id),
    [task.id],
  );
  assert.equal(f.service.history().length, 1, '管理下载历史持久保留');

  const restarted = f.restart({ runEpoch: 2 });
  const after = restarted.panel();
  assert.equal(after.history.length, 0, '重启后面板不续列上次已完成条目');
  assert.equal(after.running.length, 0);
  assert.equal(restarted.history().length, 1, '管理历史重启后仍可查');
});
