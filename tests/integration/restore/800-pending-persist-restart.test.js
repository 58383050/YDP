// 800：保留下载内容与待确认状态，下次打开可继续处理（重启后持久化原始 tier/angle 与临时字节）。
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreFixture, until, NOT_IMAGE } from './_fixture.js';
import { createPendingRestore } from '../../../src/server/restore/pending.js';
import { rotationSidecarOf } from '../../../src/server/library/naming.js';

test('800 重启恢复：新进程只凭持久表与待确认目录就能列出并按原 tier/angle 确认入库且计入完成', async (t) => {
  const f = restoreFixture(t, { transfer: async () => ({ bytes: NOT_IMAGE }) });
  const res = await f.service.requestCard({ workId: 8501, pageKey: 'p0', tier: 2, angle: 180 });
  await until(() => f.restore.pending.list().length === 1);

  const reopened = createPendingRestore({
    db: f.db,
    libraryRepo: f.library.repo,
    rootOf: () => f.libraryRoot,
    pendingDir: f.pendingDir,
    clock: () => Date.now(),
    freeNameFor: (relPath) => relPath,
    requestCard: async () => ({ created: true }),
    isMemberInFlight: (member) => f.repo.isMemberInFlight(member),
    completeTask: (taskId, meta) => f.repo.completeConfirmed(taskId, { ...meta, runEpoch: 2 }),
  });
  const [item] = reopened.list();
  assert.deepEqual(item, { id: 1, workId: 8501, pageKey: 'p0', reason: 'download_not_image' });
  const out = reopened.confirm(item.id);
  assert.equal(out.fileRelPath, res.task.target_rel_path);
  const abs = path.join(f.libraryRoot, out.fileRelPath);
  assert.equal(fs.readFileSync(abs).equals(NOT_IMAGE), true, '重启后临时字节仍在并可入库');
  assert.equal(fs.readFileSync(rotationSidecarOf(abs), 'utf8').trim(), '180', '重启后仍按持久化角度写 .rot 边车');
  assert.equal(f.repo.getTask(res.task.id).status, 'completed');
});
