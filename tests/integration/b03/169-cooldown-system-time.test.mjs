// 169（G-CAND-177）滚动 24 小时冷却的持久 normalSince 事实：重启可读回且不被修改，
// 系统时间前进/跳跃均不会触发额外校时或强制探测（HTTP 黑盒契约）。
// （autoCheckPaused 内部 24h-1ms/24h 边界由 tests/unit/account-health/human-actions.test.js 与 probe-plan.test.js 覆盖。）
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan, HOUR_MS,
} from './_probe-fixture.mjs';

test('169 持久 normalSince 重启可读回，时间边界与跳跃均不误探测或引入校时', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv);
  upstream.set(acc.homepagePath, { status: 429 });

  const t0 = Date.now();
  const res = await actAccount(srv, acc.accountId, 'normal');
  assert.equal(res.applied, true);
  const persisted = getRecord(srv.openDb(), acc.accountId);
  assert.ok(persisted.plan.normalSince >= t0 - 1000 && persisted.plan.normalSince <= Date.now() + 1000, '人工确认时刻是持久事实');

  // 重启读回后 normalSince 原样保留。
  await srv.restart();
  assert.equal(getRecord(srv.openDb(), acc.accountId).plan.normalSince, persisted.plan.normalSince);
  assert.equal(upstream.requests.length, 0);

  // 24h 前、24h 整、100h 跳跃：持久事实可读回且均不产生隐式强制探测。
  for (const offset of [24 * HOUR_MS - 2000, 24 * HOUR_MS, 100 * HOUR_MS]) {
    const target = Date.now() - offset;
    patchPlan(srv.openDb(), acc.accountId, { normalSince: target });
    assert.equal(getRecord(srv.openDb(), acc.accountId).plan.normalSince, target);
    const rev = await srv.request('POST', '/api/account-health/archived-review');
    assert.equal(rev.status, 200);
    assert.equal(upstream.requests.length, 0);
  }
  assert.equal(getRecord(srv.openDb(), acc.accountId).state, 'normal');
});
