// 717/718/724/733：在办状态分类只有一处权威，面板与仓储查询共用同一集合。
import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTIVE_STATUSES, isActiveStatus } from '../../../src/server/download/task-status.js';
import { downloadFixture, request } from './_fixture.js';

test('717 在办状态唯一：面板分类与仓储有效任务查询同源', async (t) => {
  const f = downloadFixture(t);
  const rows = [];
  for (const status of [...ACTIVE_STATUSES, 'completed', 'aborted']) {
    const workId = 9000 + rows.length;
    const { task } = await f.controls.request(request({ workId }));
    f.db.prepare('UPDATE download_task SET status = ? WHERE id = ?').run(status, task.id);
    rows.push({ status, workId });
  }

  const panel = f.service.panel();
  assert.deepEqual(
    panel.running.map((item) => item.status).sort(),
    [...ACTIVE_STATUSES].sort(),
    '面板在办项只取在办集合',
  );
  assert.equal(isActiveStatus('completed'), false);
  assert.equal(isActiveStatus('aborted'), false);

  for (const { status, workId } of rows) {
    const found = f.repo.findActive({ artistId: 1, workId, pageIndex: 0 });
    assert.equal(found != null, isActiveStatus(status), `仓储有效任务查询与分类同源：${status}`);
  }
});
