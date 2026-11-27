// 731：网络中断时任务留在队列安静等待，恢复后无需再点即自动继续。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';

async function until(done) {
  for (let i = 0; i < 500 && !done(); i += 1) await tick();
}

test('731 断网期间不空转、任务留队，恢复后自动完成', async (t) => {
  let online = false;
  let calls = 0;
  const f = downloadFixture(t, {
    transfer: async () => {
      calls += 1;
      if (!online) throw new Error('network_down');
      return { bytes: Buffer.from([1, 2, 3]) };
    },
  });
  f.service.start();
  const first = await f.controls.request(request());
  await until(() => f.repo.getTask(first.task.id).status === 'failed');
  assert.equal(calls, 1);

  for (let i = 0; i < 20; i += 1) await tick();
  assert.equal(calls, 1, '等待期间不重试空转');
  assert.equal(f.repo.getTask(first.task.id).attempts, 1);

  const again = await f.controls.request(request());
  assert.equal(again.created, false, '任务仍在队列，不重复建');
  assert.equal(again.task.id, first.task.id);

  online = true;
  await f.schedule.flush();
  await until(() => f.repo.getTask(first.task.id).status === 'completed');
  assert.equal(calls, 2, '恢复后仅一次重取');
  assert.equal(f.repo.getTask(first.task.id).status, 'completed');
});
