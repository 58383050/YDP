// 159（G-CAND-166）人工标记正常时已在途的旧停用探活请求可自然结束，但不得影响账号。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan, getFaultState,
  profileReply, createGate, waitUntil, DAY_MS,
} from './_probe-fixture.mjs';

test('159 在途旧请求自然结束后结果作废，账号仍为人工正常', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv);
  await actAccount(srv, acc.accountId, 'disable');

  const past = Date.now() - 1000;
  patchPlan(srv.openDb(), acc.accountId, { disabledAt: past - 30 * DAY_MS, anchorAt: past - 30 * DAY_MS, nextDueAt: past });

  const gate = createGate();
  upstream.set(acc.homepagePath, { ...profileReply(acc.accountUid), gate: gate.promise });

  await srv.restart();
  await upstream.waitRequest((r) => r.path === acc.homepagePath, 5000);

  const restored = await actAccount(srv, acc.accountId, 'normal');
  assert.equal(restored.applied, true);
  gate.release();

  const db = srv.openDb();
  await waitUntil(
    () => getFaultState(db).events.filter((e) => e.eventType === 'voided_audit').length === 1,
    { message: '等待在途旧请求作废审计落库' },
  );

  const rec = getRecord(db, acc.accountId);
  assert.equal(rec.state, 'normal');
  assert.equal(rec.version, 2);
  assert.equal(rec.plan.lastVerdict, '', '旧恢复结果不写入当前计划');
  assert.equal(getFaultState(db).faults.length, 0);
  assert.equal(
    getFaultState(db).events.filter((e) => e.eventType === 'voided_audit').length,
    1,
    '只留一条作废审计',
  );
});
