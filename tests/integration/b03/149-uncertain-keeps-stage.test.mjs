// 149（G-CAND-156）不确定结果不消耗轮询阶段：403 不推进档位、只排 7 天安全复检、不建故障。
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

test('149 403 不消耗阶段：stage 不变、7 天后复检、无故障', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });
  fx.platform.set(acc.homepagePath, { status: 403 });

  now.v = fx.START_MS + 30 * DAY_MS;
  const traces = await health.runDueProbes();
  assert.equal(traces.length, 1);
  assert.equal(fx.platform.requests.length, 1);
  const rec = health.repo.getRecord(acc.accountId);
  assert.equal(rec.state, 'disabled', '不确定结果不改账号状态');
  assert.equal(rec.plan.stage, 0, '不消耗轮询阶段');
  assert.equal(rec.plan.lastVerdict, 'uncertain');
  assert.equal(rec.plan.nextDueAt, now.v + 7 * DAY_MS, '7 天安全复检');
  assert.equal(health.repo.getFaultState().faults.length, 0, '不确定不建故障、不进人工处理');
});
