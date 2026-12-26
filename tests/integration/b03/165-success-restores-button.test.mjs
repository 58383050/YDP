// 165（G-CAND-173）自动探活确认恢复后：按钮自动重新显示（state=active）、只关闭该次主页故障、
// 无额外提示（只有一次面板变更事件，不是通知或新待办）。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan, getFaultState,
  countOpenFaults, profileReply, createGate, waitUntil, DAY_MS,
} from './_probe-fixture.mjs';

test('165 探活恢复：按钮重现、nextDueAt 归零、只关当次主页故障、只发一次变更', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv);
  await actAccount(srv, acc.accountId, 'disable');

  upstream.set(acc.homepagePath, { status: 404, body: '<p>Page not found</p>' });
  const past = Date.now() - 1000;
  patchPlan(srv.openDb(), acc.accountId, { disabledAt: past - 30 * DAY_MS, anchorAt: past - 30 * DAY_MS, nextDueAt: past });
  await srv.restart();
  let db = srv.openDb();
  await waitUntil(() => countOpenFaults(db, acc.accountId, 'homepage_404') === 1, { message: '等待首次 404 建故障' });

  // 切换到可恢复主页，并用 gate 暂停启动探活，待真实 SSE 客户端连接后再放行，精确捕获单条事件。
  const gate = createGate();
  upstream.set(acc.homepagePath, { ...profileReply(acc.accountUid), gate: gate.promise });
  patchPlan(db, acc.accountId, { nextDueAt: Date.now() - 1000 });
  await srv.restart();
  await upstream.waitRequest((r) => r.path === acc.homepagePath && upstream.requests.length >= 2, 5000);

  const sse = await srv.openSse('/api/artist-panel/stream');
  gate.release();

  const ev = await sse.waitEvent(
    (e) => e.event === 'panel-changed' && e.data?.accountId === acc.accountId && e.data?.change === 'success',
    5000,
  );
  assert.equal(ev.data.kind, 'account-health');
  await new Promise((resolve) => setTimeout(resolve, 100));
  const added = sse.events.filter((e) => e.data?.accountId === acc.accountId);
  assert.equal(added.length, 1, '只有一次状态变更事件，无额外提示');
  sse.close();

  db = srv.openDb();
  const rec = getRecord(db, acc.accountId);
  assert.equal(rec.state, 'active', '隐藏按钮重新显示');
  assert.equal(rec.plan.nextDueAt, 0, '旧停用轮询结束');
  const fault = getFaultState(db).faults.find((f) => f.accountId === acc.accountId);
  assert.equal(fault.state, 'resolved', '只关闭该次主页故障');
});
