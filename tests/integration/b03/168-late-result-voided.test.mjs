// 168（G-CAND-176）人工标注正常前在途的探活结果可自然结束，但结果作废且只留审计：
// 不改计划、不建故障、不写人工动作。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan, getFaultState,
  listActions, createGate, waitUntil, DAY_MS,
} from './_probe-fixture.mjs';

test('168 迟到结果作废：计划不动、无故障、无人工动作，只留一条审计', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv);
  await actAccount(srv, acc.accountId, 'disable');

  const past = Date.now() - 1000;
  patchPlan(srv.openDb(), acc.accountId, { disabledAt: past - 30 * DAY_MS, anchorAt: past - 30 * DAY_MS, nextDueAt: past });

  const gate = createGate();
  upstream.set(acc.homepagePath, { status: 404, body: '<p>Page not found</p>', gate: gate.promise });

  await srv.restart();
  await upstream.waitRequest((r) => r.path === acc.homepagePath, 5000);
  await actAccount(srv, acc.accountId, 'normal');
  gate.release();

  const db = srv.openDb();
  await waitUntil(() => getFaultState(db).events.length >= 1, { message: '等待迟到 404 作废审计落库' });

  const rec = getRecord(db, acc.accountId);
  assert.equal(rec.state, 'normal');
  assert.equal(rec.plan.stage, 0, '作废结果不推进档位');
  assert.equal(rec.plan.nextDueAt, 0, '作废结果不重排轮询');
  assert.equal(rec.plan.lastVerdict, '');
  const st = getFaultState(db);
  assert.equal(st.faults.length, 0, '不建 404 待办');
  assert.equal(st.events.length, 1, '只留审计，没有其它事件');
  assert.equal(st.events[0].eventType, 'voided_audit');
  assert.equal(listActions(db, acc.accountId).length, 2, '只有停用与正常两条人工动作，作废结果不写动作');
});

test('168 其它自动核验（归档批量复查）的迟到 404 同样只落作废审计', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv);
  await actAccount(srv, acc.accountId, 'disable');

  const gate = createGate();
  upstream.set(acc.homepagePath, { status: 404, body: '<p>Page not found</p>', gate: gate.promise });

  const reviewPromise = srv.request('POST', '/api/account-health/archived-review');
  await upstream.waitRequest((r) => r.path === acc.homepagePath, 5000);
  // 在途期间经真实账号入口人工标正常：该结果必须作废，不改状态、不建故障。
  await actAccount(srv, acc.accountId, 'normal');
  gate.release();
  const res = await reviewPromise;
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { checked: 1, restored: 0 });

  const db = srv.openDb();
  const st = getFaultState(db);
  assert.equal(st.faults.length, 0, '迟到 404 不建主待办');
  assert.equal(st.events.length, 1, '只留一条作废审计');
  assert.equal(st.events[0].eventType, 'voided_audit');
  assert.match(st.events[0].detail, /reqVersion=1/);
  assert.match(st.events[0].detail, /result=still_not_recovered/);
  assert.equal(getRecord(db, acc.accountId).state, 'normal', '人工处置结果保持');
});
