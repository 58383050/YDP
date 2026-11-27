// 728：队列已含相同图片不重复加入；新选择加入现有队列，不顶替已排队任务。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';

test('728 同一图片已在队列时不重复建任务，沿用原任务', async (t) => {
  const f = downloadFixture(t);
  const first = await f.controls.request(request({ contentKey: 'k-728' }));
  assert.equal(first.created, true);

  const sameImage = await f.controls.request(
    request({
      workId: 144510339,
      pageIndex: 1,
      url: 'https://example.test/144510339-p1.jpg',
      targetRelPath: '画师甲/144510339 p1 画师甲.jpg',
      contentKey: 'k-728',
    }),
  );
  assert.equal(sameImage.created, false, '同一图片不重复加入队列');
  assert.equal(sameImage.reason, 'task_exists');
  assert.equal(sameImage.task.id, first.task.id);
  assert.equal(f.repo.listTasks().length, 1);
});

test('728 新选择加入现有队列，按序排在已排队任务之后', async (t) => {
  const f = downloadFixture(t, { concurrency: 1 });
  f.service.start();
  const first = await f.controls.request(request());
  const second = await f.controls.request(
    request({
      workId: 150385156,
      url: 'https://example.test/150385156.jpg',
      targetRelPath: '画师甲/150385156 p0 画师甲.jpg',
    }),
  );

  assert.equal(f.transfers.length, 1);
  assert.equal(f.transfers[0].task.id, first.task.id, '既有任务先跑');
  assert.equal(f.repo.getTask(second.task.id).status, 'pending', '新选择排队等待');

  f.transfers[0].resolve({ bytes: Buffer.from([1, 2, 3]) });
  await tick();
  await tick();
  assert.equal(f.transfers.length, 2);
  assert.equal(f.transfers[1].task.id, second.task.id);
  assert.equal(f.repo.getTask(first.task.id).status, 'completed');

  f.transfers[1].resolve({ bytes: Buffer.from([4, 5, 6]) });
  await tick();
  await tick();
  assert.equal(f.repo.getTask(second.task.id).status, 'completed');
});
