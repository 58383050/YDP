// 734：新图排在旧队列后（不抢先、不打乱）；已发任务失败后无限自动重试，不设次数上限。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';

function reqOf(workId) {
  return request({
    workId,
    url: `https://example.test/${workId}.jpg`,
    targetRelPath: `画师甲/${workId} p0 画师甲.jpg`,
  });
}

test('734 新图排在旧队列后，前一张完成才逐张按序推进', async (t) => {
  const pending = [];
  const calls = [];
  const f = downloadFixture(t, {
    concurrency: 1,
    transfer: (task) =>
      new Promise((resolve, reject) => {
        calls.push(task.id);
        pending.push({ task, resolve, reject });
      }),
  });
  f.service.start();

  const a = await f.controls.request(reqOf(160000001));
  const b = await f.controls.request(reqOf(160000002));
  const c = await f.controls.request(reqOf(160000003));
  assert.deepEqual(calls, [a.task.id]);
  assert.equal(f.repo.nextPending().id, b.task.id, '旧队列先入先出');

  const d = await f.controls.request(reqOf(160000004));
  assert.deepEqual(calls, [a.task.id], '新图不抢占正在进行的任务');
  assert.equal(f.repo.nextPending().id, b.task.id, '新图排在旧队列后');

  pending.at(-1).resolve({ bytes: Buffer.from([1, 0]) });
  await tick();
  await tick();
  assert.equal(f.repo.getTask(a.task.id).status, 'completed');

  for (const expected of [b, c, d]) {
    const current = pending.at(-1);
    assert.equal(current.task.id, expected.task.id, '按旧队列顺序推进');
    current.resolve({ bytes: Buffer.from([1, expected.task.id & 0xff]) });
    await tick();
    await tick();
    assert.equal(f.repo.getTask(expected.task.id).status, 'completed');
  }
  assert.deepEqual(calls, [a.task.id, b.task.id, c.task.id, d.task.id], '打乱即在此断言处失败');
});

test('734 已发任务失败后不限次数自动重试，任务行只有一条', async (t) => {
  let calls = 0;
  const f = downloadFixture(t, {
    concurrency: 1,
    transfer: async () => {
      calls += 1;
      throw new Error('network_down');
    },
  });
  f.service.start();
  const { task } = await f.controls.request(reqOf(160000005));
  await tick();
  assert.equal(f.repo.getTask(task.id).status, 'failed');

  for (let i = 0; i < 5 && f.repo.getTask(task.id).attempts < 40; i += 1) {
    await f.schedule.flush();
  }
  const after = f.repo.getTask(task.id);
  assert.ok(after.attempts >= 40, `已重试 ${after.attempts} 次，不设上限`);
  assert.equal(after.status, 'failed', '仍留队等待下一轮自动重试');
  assert.equal(f.repo.listTasks().length, 1, '重试复用同一任务行');
  assert.equal(calls, after.attempts, '每次失败都由自动重试补位');
  assert.equal(f.service.panel().running[0].attempts, after.attempts);
});
