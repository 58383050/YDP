// 164（G-CAND-172）人工停用与后台自动探活恢复同时发生：人工新停用优先。
// 旧恢复成功响应不能覆盖新停用、不能让隐藏按钮重新显示、不能删除停用计划。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan, getFaultState,
  profileReply, createGate, waitUntil, assertNear, DAY_MS,
} from './_probe-fixture.mjs';

test('164 旧恢复成功结果不得覆盖新停用、不删停用计划、不产生已解决事件', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv);
  await actAccount(srv, acc.accountId, 'disable');

  const past = Date.now() - 1000;
  patchPlan(srv.openDb(), acc.accountId, { disabledAt: past - 30 * DAY_MS, anchorAt: past - 30 * DAY_MS, nextDueAt: past });

  const gate = createGate();
  upstream.set(acc.homepagePath, { ...profileReply(acc.accountUid), gate: gate.promise });

  await srv.restart();
  await upstream.waitRequest((r) => r.path === acc.homepagePath, 5000);

  await actAccount(srv, acc.accountId, 'normal');
  const secondDisableAt = Date.now();
  const again = await actAccount(srv, acc.accountId, 'disable');
  assert.equal(again.applied, true);
  gate.release();

  const db = srv.openDb();
  await waitUntil(
    () => getFaultState(db).events.filter((e) => e.eventType === 'voided_audit').length === 1,
    { message: '等待旧恢复结果作废审计落库' },
  );

  const rec = getRecord(db, acc.accountId);
  assert.equal(rec.state, 'disabled', '隐藏按钮不因旧恢复结果重现');
  assert.equal(rec.version, 3);
  assert.equal(rec.plan.stage, 0, '新停用计划不被旧结果推进');
  assertNear(rec.plan.nextDueAt, secondDisableAt + 30 * DAY_MS, 5000, '停用计划未被删除');
  assert.equal(rec.plan.lastVerdict, '');
  assert.equal(
    getFaultState(db).events.filter((e) => e.eventType === 'resolved').length,
    0,
    '旧恢复结果不得写成已解决事件',
  );
});
