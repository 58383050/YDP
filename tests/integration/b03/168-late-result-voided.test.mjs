// 168（G-CAND-176）人工标注正常前在途的探活结果可自然结束，但结果作废且只留审计：
// 不改计划、不建故障、不写人工动作。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { DAY_MS } from '../../../src/server/account-health/probe-plan.js';
import { m3Fixture, seedAccount, call } from '../account-health/_fixture.js';

function healthOver(fx, now, extra = {}) {
  return createAccountHealthServices({
    db: fx.db,
    clock: () => now.v,
    publish: (detail) => fx.published.push({ type: 'panel-changed', detail }),
    baseUrl: fx.platform.baseUrl,
    accountOf: (id) => fx.identityRepo.getAccount(id),
    identityAccounts: () => fx.identityRepo.listAllAccounts(),
    ...extra,
  });
}

function notFoundObs(url) {
  return {
    ok: true,
    status: 404,
    finalUrl: url,
    redirectedOffDomain: false,
    errorKind: null,
    headers: {
      accountUid: '',
      pageKind: '',
      isHomepage: true,
      requiresLogin: false,
      cfMitigated: '',
      retryAfter: '',
      contentType: 'text/html',
    },
    body: '',
  };
}

test('168 迟到结果作废：计划不动、无故障、无人工动作，只留一条审计', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const gate = { sent: false, release: null };
  gate.promise = new Promise((resolve) => { gate.release = resolve; });
  const fetchGet = async (url) => {
    gate.sent = true;
    await gate.promise;
    return notFoundObs(url);
  };
  const health = healthOver(fx, now, { fetchGet });
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });

  now.v = fx.START_MS + 30 * DAY_MS;
  const running = health.runDueProbes();
  for (let i = 0; i < 400 && !gate.sent; i += 1) await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(gate.sent, true);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'normal' } });
  gate.release();
  const traces = await running;
  assert.equal(traces[0].voided, true);

  const rec = health.repo.getRecord(acc.accountId);
  assert.equal(rec.state, 'normal');
  assert.equal(rec.plan.stage, 0, '作废结果不推进档位');
  assert.equal(rec.plan.nextDueAt, 0, '作废结果不重排轮询');
  assert.equal(rec.plan.lastVerdict, '');
  const st = health.repo.getFaultState();
  assert.equal(st.faults.length, 0, '不建 404 待办');
  assert.equal(st.events.length, 1, '只留审计，没有其它事件');
  assert.equal(st.events[0].eventType, 'voided_audit');
  assert.equal(health.repo.listActions(acc.accountId).length, 2, '只有停用与正常两条人工动作，作废结果不写动作');
});

test('168 其它自动核验（归档批量复查）的迟到 404 同样只落作废审计', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const gate = { sent: false, release: null };
  gate.promise = new Promise((resolve) => { gate.release = resolve; });
  const fetchGet = async (url) => {
    gate.sent = true;
    await gate.promise;
    return notFoundObs(url);
  };
  const health = healthOver(fx, now, { fetchGet });
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });

  const running = health.reviewArchivedAccounts();
  for (let i = 0; i < 400 && !gate.sent; i += 1) await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(gate.sent, true, '自动复查已发出请求');
  // 在途期间经真实账号入口人工标正常：该结果必须作废，不改状态、不建故障。
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'normal' } });
  gate.release();
  const result = await running;
  assert.deepEqual(result, { checked: 1, restored: 0 });

  const st = health.repo.getFaultState();
  assert.equal(st.faults.length, 0, '迟到 404 不建主待办');
  assert.equal(st.events.length, 1, '只留一条作废审计');
  assert.equal(st.events[0].eventType, 'voided_audit');
  assert.match(st.events[0].detail, /reqVersion=1/);
  assert.match(st.events[0].detail, /result=still_not_recovered/);
  assert.equal(health.repo.getRecord(acc.accountId).state, 'normal', '人工处置结果保持');
});
