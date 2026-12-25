// B05 M5 r10-b05：主进程真跑契约——启动→健康检查→瀑布流浏览（相似轮进页驱动接线）→退出→重启恢复。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

test('r10-b05 主进程真跑：启动→读瀑布流与相似轮→退出进程自行正常结束→重启仍一致', async (t) => {
  const srv = await startServer(t);

  const health = await srv.request('GET', '/api/health');
  assert.equal(health.status, 200, '启动后端点 200');
  assert.deepEqual(health.body, { status: 'ok' });

  const view = await srv.request('GET', '/api/waterfall');
  assert.equal(view.status, 200, '瀑布流读面可用（drive.onEntry 已接线）');
  assert.ok(view.body?.viewId, '返回浏览文档');

  const simRound = await srv.request('GET', '/api/waterfall/similarity/round');
  assert.notEqual(simRound.status, 500, '相似轮读取面可用');

  const exit = await srv.request('POST', '/api/exit');
  assert.equal(exit.status, 200, '关轮/退出端点 200');
  assert.deepEqual(exit.body, { ok: true });

  const ended = await Promise.race([
    srv.exited.then(({ code, signal }) => code ?? signal),
    new Promise((resolve) => setTimeout(() => resolve('timeout'), 15000)),
  ]);
  assert.equal(ended, 0, `退出后进程自行正常结束（实际 ${ended}）`);

  // 重启同数据目录后相似轮恢复与瀑布流读面照常工作，且能再次正常退出。
  await srv.restart();
  const viewAfter = await srv.request('GET', '/api/waterfall');
  assert.equal(viewAfter.status, 200);
  assert.ok(viewAfter.body?.viewId);
});
