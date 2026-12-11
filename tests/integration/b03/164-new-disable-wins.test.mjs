// 164（G-CAND-172）人工停用与后台自动探活恢复同时发生：人工新停用优先。
// 旧恢复成功响应不能覆盖新停用、不能让隐藏按钮重新显示、不能删除停用计划。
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

test('164 旧恢复成功结果不得覆盖新停用、不删停用计划、不产生已解决事件', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const gate = { sent: false, release: null };
  gate.promise = new Promise((resolve) => { gate.release = resolve; });
  const fetchGet = async (url) => {
    gate.sent = true;
    await gate.promise;
    return successObs(url, acc.accountUid);
  };
  const health = healthOver(fx, now, { fetchGet });
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });

  now.v = fx.START_MS + 30 * DAY_MS;
  const running = health.runDueProbes();
  for (let i = 0; i < 400 && !gate.sent; i += 1) await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(gate.sent, true);
  fx.setNow(now.v);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'normal' } });
  const secondDisableAt = now.v + 60_000;
  fx.setNow(secondDisableAt);
  const again = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST',
    body: { action: 'disable' },
  });
  assert.equal(again.body.applied, true);
  gate.release();
  const traces = await running;
  assert.equal(traces[0].voided, true);

  const rec = health.repo.getRecord(acc.accountId);
  assert.equal(rec.state, 'disabled', '隐藏按钮不因旧恢复结果重现');
  assert.equal(rec.version, 3);
  assert.equal(rec.plan.stage, 0, '新停用计划不被旧结果推进');
  assert.equal(rec.plan.nextDueAt, secondDisableAt + 30 * DAY_MS, '停用计划未被删除');
  assert.equal(rec.plan.lastVerdict, '');
  assert.equal(
    health.repo.getFaultState().events.filter((e) => e.eventType === 'resolved').length,
    0,
    '旧恢复结果不得写成已解决事件',
  );
});
