// 708/1030：作品身份双表示整改（E2）——命名只认平台 sourcePid，内部 workId 不参与命名。
import test from 'node:test';
import assert from 'node:assert/strict';
import { pageIndexOf } from '../../../src/server/platform/page-key.js';
import { downloadFixture } from './_fixture.js';

const pixivUrl = 'https://i.pximg.net/img-original/img/2026/01/01/00/00/00/900_p0.png';

test('708 slow resolution persists the click and admits it once on completion', async t => {
  const remote = Promise.withResolvers();
  const fixture = downloadFixture(t, { resolveCard: () => remote.promise });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const card = { workId: 1, pageKey: 'p0', tier: 4, angle: 90, force: true };
  const receipt = fixture.service.requestCard(card);
  t.mock.timers.tick(1500);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal((await Promise.race([receipt, {}])).reason, 'source_deferred');
  assert.deepEqual(fixture.repo.getDeferred(card), card);
  remote.resolve({ artistId: 1, artistName: 'a1', sourcePid: '900', url: pixivUrl });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(fixture.repo.listTasks().length, 1);
  assert.equal(fixture.repo.getDeferred(card), null);
});

test('708/1030 命名取平台 sourcePid，workId 与 sourcePid 不同也不混用', async (t) => {
  const f = downloadFixture(t, {
    resolveCard: async () => ({ artistId: 1, artistName: 'a1', sourcePid: '900', url: pixivUrl }),
  });
  const res = await f.service.requestCard({ workId: 1, pageKey: 'p0' });
  assert.equal(res.created, true);
  assert.equal(res.task.target_rel_path, 'a1/900 p0 a1.png');
  assert.equal(res.task.work_id, 1);
});

test('708/1030 已知来源缺平台身份即拒绝建任务，不退回 workId', async (t) => {
  const f = downloadFixture(t, {
    resolveCard: async () => ({ artistId: 1, artistName: 'a1', sourcePid: null, url: pixivUrl }),
  });
  await assert.rejects(f.service.requestCard({ workId: 1, pageKey: 'p0' }), /invalid_request/);
  assert.equal(f.repo.listTasks().length, 0);
});

test('708/1030 pageKey 与 pageIndex 唯一映射（同一事实不得两写）', () => {
  assert.equal(pageIndexOf('p1'), 1);
  assert.equal(pageIndexOf('p0'), 0);
});
