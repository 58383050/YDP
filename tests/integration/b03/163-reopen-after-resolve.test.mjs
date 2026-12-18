// 163（G-CAND-170）人工正常或探活恢复不构成永久豁免：主待办已解决后再次可信 404 仍进处理区。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { DAY_MS } from '../../../src/server/account-health/probe-plan.js';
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

async function act(fx, accountId, action) {
  const { body } = await call(fx.api, `/api/accounts/${accountId}/action`, { method: 'POST', body: { action } });
  assert.equal(body.applied, true);
}

test('163 已解决后再次可信 404 重新进入处理区', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });

  await act(fx, acc.accountId, 'disable');
  now.v = fx.START_MS + 30 * DAY_MS;
  await health.runDueProbes();
  assert.equal(health.repo.countOpenFaults(acc.accountId, 'homepage_404'), 1);

  // 人工正常：只解决该次主页故障，不写永久白名单
  fx.setNow(now.v);
  await act(fx, acc.accountId, 'normal');
  const resolved = health.repo.getFaultState().faults.find((f) => f.accountId === acc.accountId);
  assert.equal(resolved.state, 'resolved');

  // 再次停用后新一轮可信 404：同一共享故障 ID 重新进入处理区
  now.v += 60_000;
  fx.setNow(now.v);
  await act(fx, acc.accountId, 'disable');
  now.v += 30 * DAY_MS;
  await health.runDueProbes();
  assert.equal(health.repo.countOpenFaults(acc.accountId, 'homepage_404'), 1, '重新 open');
  const reopened = health.repo.getFaultState().faults.find((f) => f.accountId === acc.accountId);
  assert.equal(reopened.state, 'open');
  assert.equal(reopened.issue, resolved.issue, '同一共享故障标识，不是第二套待办');
});
