// 730：未下载完整的图重试/重启都从头取整份，不续传；已成功的不再重下。
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';

async function until(done) {
  for (let i = 0; i < 500 && !done(); i += 1) await tick();
}

test('730 失败后重试从头取整份并覆盖残留，成功后不再重下', async (t) => {
  const payload = Buffer.from([1, 2, 3, 4, 5]);
  const calls = [];
  const f = downloadFixture(t, {
    transfer: async (task) => {
      calls.push(task);
      if (calls.length === 1) throw new Error('network_down');
      return { bytes: payload };
    },
  });
  f.service.start();
  const { task } = await f.controls.request(request());
  await until(() => f.repo.getTask(task.id).status === 'failed');

  const target = path.join(f.libraryRoot, task.target_rel_path);
  fs.writeFileSync(target, Buffer.from([1]), 'binary');
  assert.equal(fs.statSync(target).size, 1, '残留一个未完整文件');

  await f.schedule.flush();
  await until(() => f.repo.getTask(task.id).status === 'completed');
  assert.equal(calls.length, 2);
  assert.deepEqual(fs.readFileSync(target), payload, '整份覆盖，不续接残留');
  for (const call of calls) {
    assert.equal(call.offset, undefined, '不带断点偏移');
    assert.equal(call.rangeStart, undefined, '不带断点区间');
  }

  const restarted = f.restart({ runEpoch: 2 });
  restarted.start();
  await tick();
  await f.schedule.flush();
  assert.equal(calls.length, 2, '已成功的不重下');
  assert.equal(f.repo.getTask(task.id).status, 'completed');
});
