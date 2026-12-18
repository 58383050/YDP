// 159（G-CAND-166）人工标记正常时已在途的旧停用探活请求可自然结束，但不得影响账号。
// 用注入 fetchGet 卡住响应：请求发出后人工「正常」，再放行——结果作废，账号保持人工正常。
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

function successObs(url, uid) {
  return {
    ok: true,
    status: 200,
    finalUrl: url,
    redirectedOffDomain: false,
    errorKind: null,
    headers: {
      accountUid: uid,
      pageKind: 'profile',
      isHomepage: true,
      requiresLogin: false,
      cfMitigated: '',
      retryAfter: '',
      contentType: 'text/html',
    },
    body: '',
  };
}

function gated(replyFor) {
  const gate = { sent: false, release: null };
  gate.promise = new Promise((resolve) => { gate.release = resolve; });
  const fetchGet = async (url) => {
    gate.sent = true;
    await gate.promise;
    return replyFor(url);
  };
  return { gate, fetchGet };
}

async function waitSent(gate) {
  for (let i = 0; i < 400 && !gate.sent; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  assert.equal(gate.sent, true, '探活请求已发出');
}

test('159 在途旧请求自然结束后结果作废，账号仍为人工正常', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const { gate, fetchGet } = gated((url) => successObs(url, acc.accountUid));
  const health = healthOver(fx, now, { fetchGet });
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });

  now.v = fx.START_MS + 30 * DAY_MS;
  const running = health.runDueProbes();
  await waitSent(gate);
  const restored = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST',
    body: { action: 'normal' },
  });
  assert.equal(restored.body.applied, true);
  gate.release();
  const traces = await running; // 请求自然收完，未被中断

  assert.equal(traces[0].voided, true);
  const rec = health.repo.getRecord(acc.accountId);
  assert.equal(rec.state, 'normal');
  assert.equal(rec.version, 2);
  assert.equal(rec.plan.lastVerdict, '', '旧恢复结果不写入当前计划');
  assert.equal(health.repo.getFaultState().faults.length, 0);
  assert.equal(
    health.repo.getFaultState().events.filter((e) => e.eventType === 'voided_audit').length,
    1,
    '只留一条作废审计',
  );
});
