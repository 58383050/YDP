// 149（G-CAND-156）不确定结果不消耗轮询阶段：403 不推进档位、只排 7 天安全复检、不建故障。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan, getFaultState,
  waitUntil, assertNear, DAY_MS, RECHECK_MS,
} from './_probe-fixture.mjs';

test('149 403 不消耗阶段：stage 不变、7 天后复检、无故障', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv);
  await actAccount(srv, acc.accountId, 'disable');
  upstream.set(acc.homepagePath, { status: 403, body: 'Forbidden' });

  const now = Date.now();
  patchPlan(srv.openDb(), acc.accountId, { disabledAt: now - 30 * DAY_MS, anchorAt: now - 30 * DAY_MS, nextDueAt: now - 1000 });
  await srv.restart();
  const db = srv.openDb();
  await waitUntil(() => getRecord(db, acc.accountId).plan.lastVerdict === 'uncertain', { message: '等待 403 探活结算' });

  assert.equal(upstream.requests.length, 1);
  const rec = getRecord(db, acc.accountId);
  assert.equal(rec.state, 'disabled', '不确定结果不改账号状态');
  assert.equal(rec.plan.stage, 0, '不消耗轮询阶段');
  assert.equal(rec.plan.lastVerdict, 'uncertain');
  assertNear(rec.plan.nextDueAt, Date.now() + RECHECK_MS, 10_000, '7 天安全复检');
  assert.equal(getFaultState(db).faults.length, 0, '不确定不建故障、不进人工处理');
  const faultsRes = await srv.request('GET', `/api/accounts/${acc.accountId}/faults`);
  assert.equal(faultsRes.status, 200);
  assert.deepEqual(faultsRes.body.faults, []);
});
