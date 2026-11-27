// 728：队列已含同一内容的任务不重复建项；异键＝不同版本，分别管理各自的任务。
import crypto from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadIntegrationFixture } from './_fixture.js';

const md5 = (bytes) => crypto.createHash('md5').update(bytes).digest('hex');
const URL = 'https://i.pximg.net/img-original/144510338_p0.jpg';

test('728 同内容键不重复入队；异键同作品同页另建自己的任务', async (t) => {
  const firstBytes = Buffer.from('queued-version-bytes');
  const otherBytes = Buffer.from('revised-version-bytes');
  const firstKey = md5(firstBytes);
  const otherKey = md5(otherBytes);
  let contentKey = firstKey;
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1,
      artistName: '画师甲',
      sourcePid: '144510338',
      url: URL,
      contentKey,
    }),
    transfer: async (task) => ({ bytes: task.content_key === firstKey ? firstBytes : otherBytes }),
  });

  const queued = await f.service.requestCard({ workId: 144510338, pageKey: null });
  assert.equal(queued.created, true);
  assert.equal(queued.task.content_key, firstKey);

  const sameContent = await f.controls.request({
    artistId: 1,
    workId: 150385156,
    pageIndex: 1,
    ext: 'jpg',
    url: 'https://example.test/150385156-p1.jpg',
    targetRelPath: '画师甲/150385156 p1 画师甲.jpg',
    contentKey: firstKey,
  });
  assert.equal(sameContent.created, false, '同一内容已在队列不重复建项');
  assert.equal(sameContent.reason, 'task_exists');
  assert.equal(sameContent.task.id, queued.task.id);
  assert.equal(f.repo.listTasks().length, 1);

  contentKey = otherKey;
  const revised = await f.service.requestCard({ workId: 144510338, pageKey: null });
  assert.equal(revised.created, true, '异键新版本与队列中的旧版本分别管理');
  assert.notEqual(revised.task.id, queued.task.id);
  assert.equal(revised.task.content_key, otherKey);
  assert.notEqual(revised.task.target_rel_path, queued.task.target_rel_path);
  assert.deepEqual(
    f.repo.listTasks().map((task) => task.content_key),
    [firstKey, otherKey],
  );
});
