// 711：Pixiv 多页作品每页单独作为下载单位，只下载点中的一页。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request } from './_fixture.js';

test('711 多页作品只落被点页，其他页不建任务', async (t) => {
  const f = downloadFixture(t);
  const result = await f.controls.request(
    request({ workId: 144510338, pageIndex: 2, pageKey: 'p2', targetRelPath: '画师甲/144510338 p2 画师甲.jpg' }),
  );
  assert.equal(result.created, true);
  const tasks = f.repo.listTasks();
  assert.equal(tasks.length, 1);
  assert.equal(tasks[0].work_id, 144510338);
  assert.equal(tasks[0].page_index, 2);
  assert.deepEqual(
    tasks.map((task) => task.page_index),
    [2],
    '不自动下载同作品其他页',
  );
});
