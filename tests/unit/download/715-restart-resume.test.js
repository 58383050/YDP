// 715：软件重启时原未完成的正式下载任务自动恢复执行。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';

test('715 重启后未完成（pending/running）任务自动恢复并完成', async (t) => {
  const f = downloadFixture(t);
  const first = await f.controls.request(request());
  const second = await f.controls.request(
    request({ workId: 150385156, targetRelPath: '画师甲/150385156 p0 画师甲.jpg' }),
  );
  f.repo.markRunning(second.task.id, f.clock());
  assert.equal(f.repo.getTask(second.task.id).status, 'running');
  f.controls.stop();

  const restarted = f.restart({ runEpoch: 2 });
  restarted.controls.resume();
  restarted.start();
  await tick();
  assert.equal(f.transfers.length, 2, '两条未完成任务都恢复');
  assert.deepEqual(
    f.transfers.map((x) => x.task.id).sort((x, y) => x - y),
    [first.task.id, second.task.id].sort((x, y) => x - y),
  );
  for (const pending of f.transfers) {
    pending.resolve({ bytes: Buffer.from([1, 2, 3]) });
  }
  await tick();
  await tick();
  assert.equal(f.repo.getTask(first.task.id).status, 'completed');
  assert.equal(f.repo.getTask(second.task.id).status, 'completed');
});
