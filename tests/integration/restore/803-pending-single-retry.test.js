// 803：默认跳过；仍允许用户对该图片单独主动重试，从持久行重建原请求（无需客户端回传）。
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreFixture, until, goodImage, NOT_IMAGE } from './_fixture.js';

test('803 单图重试：默认跳过不自动重入，主动重试从持久行重建原请求（workId/pageKey/tier/angle）', async (t) => {
  const state = { next: NOT_IMAGE };
  const f = restoreFixture(t, { transfer: async () => ({ bytes: state.next }) });
  await f.service.requestCard({ workId: 8503, pageKey: 'p1', tier: 4, angle: 270 });
  await until(() => f.restore.pending.list().length === 1);
  const [{ id }] = f.restore.pending.list();
  assert.equal(f.restore.pending.list().length, 1, '默认跳过：不自动重试');

  state.next = await goodImage();
  const result = await f.restore.pending.retry(id);
  assert.equal(result.created, true);
  const task = f.repo.listTasks().at(-1);
  assert.deepEqual(
    { workId: task.work_id, pageKey: task.page_key, tier: task.tier, angle: task.angle },
    { workId: 8503, pageKey: 'p1', tier: 4, angle: 270 },
  );
  assert.equal(task.target_rel_path, '画师甲/4/8503 p1 画师甲.png');
  await until(() => f.repo.getTask(task.id).status === 'completed');
  assert.equal(f.library.repo.getFile(1, task.target_rel_path).owned, 1);
  assert.deepEqual(f.restore.pending.list(), []);
  assert.deepEqual(fs.readdirSync(f.pendingDir), [], '重试受理后旧临时字节作废');
});
