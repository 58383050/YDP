import assert from 'node:assert/strict';

// Fresh fixtures only. The startup round is registered after interrupted work
// has been recovered. HTTP health alone does not establish that boundary.
export async function waitForStartupRound(t, srv) {
  const db = srv.openDb({ readOnly: true });
  try {
    const round = db.prepare("SELECT id FROM crawl_round WHERE kind = 'incremental' LIMIT 1");
    await t.waitFor(() => assert.ok(round.get(), 'startup round missing'), { timeout: 10000 });
  } finally {
    db.close();
  }
}

export async function assertStartupRecovery(t, srv, { taskId, rescanId, seededAt, taskStates }) {
  const db = srv.openDb({ readOnly: true });
  try {
    const task = db.prepare('SELECT status, updated_at FROM crawl_task WHERE id = ?');
    const rescan = db.prepare('SELECT status, updated_at FROM rescan_queue WHERE id = ?');
    await t.waitFor(() => {
      const job = task.get(taskId);
      const entry = rescan.get(rescanId);
      assert.ok(taskStates.includes(job.status), `中断任务未恢复 ${JSON.stringify(job)}`);
      assert.ok(job.updated_at > seededAt, '启动恢复应更新任务时间戳');
      assert.ok(['queued', 'running', 'done'].includes(entry.status), `中断重扫未恢复 ${JSON.stringify(entry)}`);
      assert.ok(entry.updated_at > seededAt, '启动恢复应更新重扫时间戳');
    }, { timeout: 10000 });
  } finally {
    db.close();
  }
}
