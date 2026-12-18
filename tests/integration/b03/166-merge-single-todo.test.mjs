// 166（G-CAND-174）同账号同类未解决 404 归并为一个主待办，逐次有效 404 留事件历史。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { DAY_MS } from '../../../src/server/account-health/probe-plan.js';
import { faultByIssue } from '../../../src/server/account-health/faults.js';
import { m3Fixture, seedAccount, call } from '../account-health/_fixture.js';

function healthOver(fx, now) {
  return createAccountHealthServices({
    db: fx.db,
    clock: () => now.v,
    publish: (detail) => fx.published.push({ type: 'panel-changed', detail }),
    baseUrl: fx.platform.baseUrl,
    accountOf: (id) => fx.identityRepo.getAccount(id),
    identityAccounts: () => fx.identityRepo.listAllAccounts(),
  });
}

test('166 两次可信 404 只建一个主待办、事件挂在同一待办下', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });

  now.v = fx.START_MS + 30 * DAY_MS;
  await health.runDueProbes();
  now.v += 60 * DAY_MS;
  await health.runDueProbes();

  assert.equal(health.repo.countOpenFaults(acc.accountId, 'homepage_404'), 1, '只有一个未解决主待办');
  const st = health.repo.getFaultState();
  const events = st.events.filter((e) => e.eventType === '404');
  assert.equal(events.length, 2, '两次有效 404 各留一条历史');
  assert.equal(events[0].faultId, events[1].faultId, '两条事件挂同一主待办');
  assert.equal(events[0].voided, 0);
  const issue = st.faults.find((f) => f.accountId === acc.accountId).issue;
  assert.equal(faultByIssue(st, issue).state, 'open');
});
