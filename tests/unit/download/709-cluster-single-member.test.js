// 709：相似簇中点哪张就只下载哪张，不自动展开整组。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request } from './_fixture.js';

test('709 相似簇请求只落选中成员，其余簇成员不建立任务', async (t) => {
  const f = downloadFixture(t);
  const result = await f.controls.request(
    request({
      clusterId: 9,
      clusterMembers: [
        { workId: 144510338, pageIndex: 0 },
        { workId: 150385156, pageIndex: 0 },
        { workId: 160000001, pageIndex: 1 },
      ],
      workId: 150385156,
      targetRelPath: '画师甲/150385156 p0 画师甲.jpg',
    }),
  );
  assert.equal(result.created, true);
  const tasks = f.repo.listTasks();
  assert.equal(tasks.length, 1, '整组不自动下载');
  assert.equal(tasks[0].work_id, 150385156);
  assert.equal(tasks[0].page_index, 0);
});
