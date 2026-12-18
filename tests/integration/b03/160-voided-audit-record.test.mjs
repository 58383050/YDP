// 160（G-CAND-167）人工状态改变后过期的旧探活响应只保留可核查的作废审计：
// 事件时间＝旧请求启动时间、带账号关联与作废原因、不得伪装成仍有效的 404 告警。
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

test('160 过期 404 响应只落作废审计、带旧请求时间与账号关联、不冒充有效 404 告警', async (t) => {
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

  const sentAt = fx.START_MS + 30 * DAY_MS;
  now.v = sentAt;
  const running = health.runDueProbes();
  for (let i = 0; i < 400 && !gate.sent; i += 1) await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(gate.sent, true);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'normal' } });
  gate.release();
  const traces = await running;
  assert.equal(traces[0].voided, true);

  const st = health.repo.getFaultState();
  const audits = st.events.filter((e) => e.eventType === 'voided_audit');
  assert.equal(audits.length, 1);
  assert.equal(audits[0].voided, 1);
  assert.equal(audits[0].at, sentAt, '事件时间＝旧请求启动时间');
  assert.match(audits[0].detail, new RegExp(`acct:${acc.accountId}:homepage_404`), '账号关联');
  assert.match(audits[0].detail, /结果已作废/);
  assert.match(audits[0].detail, /reqVersion=1/);
  assert.match(audits[0].detail, /curVersion=2/);
  assert.equal(st.events.filter((e) => e.eventType === '404').length, 0, '旧 404 不得记为有效 404');
  assert.deepEqual(health.faultNotices(), [], '不进主待办');
  assert.equal(st.faults.length, 0);
});
