// 160（G-CAND-167）人工状态改变后过期的旧探活响应只保留可核查的作废审计：
// 事件时间＝旧请求启动时间、带账号关联与作废原因、不得伪装成仍有效的 404 告警。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, patchPlan, getFaultState,
  createGate, waitUntil, DAY_MS,
} from './_probe-fixture.mjs';

test('160 过期 404 响应只落作废审计、带旧请求时间与账号关联、不冒充有效 404 告警', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv);
  await actAccount(srv, acc.accountId, 'disable');

  const past = Date.now() - 1000;
  patchPlan(srv.openDb(), acc.accountId, { disabledAt: past - 30 * DAY_MS, anchorAt: past - 30 * DAY_MS, nextDueAt: past });

  const gate = createGate();
  upstream.set(acc.homepagePath, { status: 404, body: '<p>Page not found</p>', gate: gate.promise });

  const sentBefore = Date.now();
  await srv.restart();
  await upstream.waitRequest((r) => r.path === acc.homepagePath, 5000);
  const sentAfter = Date.now();

  await actAccount(srv, acc.accountId, 'normal');
  gate.release();

  const db = srv.openDb();
  await waitUntil(
    () => getFaultState(db).events.filter((e) => e.eventType === 'voided_audit').length === 1,
    { message: '等待过期 404 作废审计落库' },
  );

  const st = getFaultState(db);
  const audits = st.events.filter((e) => e.eventType === 'voided_audit');
  assert.equal(audits.length, 1);
  assert.equal(audits[0].voided, 1);
  assert.ok(audits[0].at >= sentBefore - 1000 && audits[0].at <= sentAfter + 1000, '事件时间＝旧请求启动时间');
  assert.match(audits[0].detail, new RegExp(`acct:${acc.accountId}:homepage_404`), '账号关联');
  assert.match(audits[0].detail, /结果已作废/);
  assert.match(audits[0].detail, /reqVersion=1/);
  assert.match(audits[0].detail, /curVersion=2/);
  assert.equal(st.events.filter((e) => e.eventType === '404').length, 0, '旧 404 不得记为有效 404');
  assert.equal(st.faults.length, 0);

  const notifRes = await srv.request('GET', '/api/notifications');
  assert.equal(notifRes.status, 200);
  const faultCards = (notifRes.body.cards ?? []).filter((c) => c.accountId === acc.accountId);
  assert.deepEqual(faultCards, [], '不进主待办');
});
