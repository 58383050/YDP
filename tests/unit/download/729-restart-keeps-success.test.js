// 729：重开软件后成功文件保留、已成功任务不重下；原未完成任务自动继续。
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';

test('729 重启保留成功文件，仅恢复未完成任务', async (t) => {
  const f = downloadFixture(t);
  f.service.start();
  const done = await f.controls.request(request());
  const unfinished = await f.controls.request(
    request({
      workId: 150385156,
      pageIndex: 1,
      url: 'https://example.test/150385156-p1.jpg',
      targetRelPath: '画师甲/150385156 p1 画师甲.jpg',
    }),
  );
  await tick();
  assert.equal(f.transfers.length, 2);

  const payload = Buffer.from([9, 8, 7, 6]);
  f.transfers.find((x) => x.task.id === done.task.id).resolve({ bytes: payload });
  await tick();
  await tick();
  const doneFile = path.join(f.libraryRoot, '画师甲/144510338 p0 画师甲.jpg');
  assert.equal(f.repo.getTask(done.task.id).status, 'completed');
  assert.deepEqual(fs.readFileSync(doneFile), payload, '成功文件已落盘');

  f.controls.stop();
  const restarted = f.restart({ runEpoch: 2 });
  restarted.controls.resume();
  restarted.start();
  await tick();
  assert.equal(f.transfers.length, 3, '只恢复未完成任务');
  assert.equal(f.transfers[2].task.id, unfinished.task.id);
  assert.equal(f.repo.getTask(done.task.id).status, 'completed', '已成功任务不被重置');
  assert.deepEqual(fs.readFileSync(doneFile), payload, '重启后成功文件保留');
  assert.deepEqual(
    restarted.history().map((x) => x.id),
    [done.task.id],
    '历史仍含成功任务',
  );

  f.transfers[2].resolve({ bytes: Buffer.from([1]) });
  await tick();
  await tick();
  assert.equal(f.repo.getTask(unfinished.task.id).status, 'completed');
});
