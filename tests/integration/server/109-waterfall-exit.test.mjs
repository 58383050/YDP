// seq 109：瀑布流来源查询走索引（不逐卡全表扫描），且服务在查询后可正常快速退出。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

test('109 waterfall source lookup uses work_id index and exits cleanly', async (t) => {
  const srv = await startServer(t);
  const db = srv.openDb({ readOnly: true });
  const plan = db
    .prepare('EXPLAIN QUERY PLAN SELECT source, source_pid, status, origin_url FROM work_source WHERE work_id = ?')
    .all(7)
    .map((row) => row.detail)
    .join(' ');
  assert.match(plan, /SEARCH work_source .*work_id=/);

  const view = await srv.request('GET', '/api/waterfall');
  assert.equal(view.status, 200);
  assert.ok(view.body?.viewId);

  const exitRes = await srv.request('POST', '/api/exit');
  assert.equal(exitRes.status, 200);
  assert.deepEqual(exitRes.body, { ok: true });
  const { code } = await srv.exited;
  assert.equal(code, 0);
});
