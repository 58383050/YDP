// 155（G-CAND-162）同一官方域名内确认原账号的合法跳转允许；跨域迁移保持不确定。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { DAY_MS } from '../../../src/server/account-health/probe-plan.js';
import { m3Fixture, seedAccount, profileReply, call, fakePlatform } from '../account-health/_fixture.js';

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

async function disable(fx, accountId) {
  await call(fx.api, `/api/accounts/${accountId}/action`, { method: 'POST', body: { action: 'disable' } });
}

test('155 同域合法跳转判成功', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  await disable(fx, acc.accountId);
  fx.platform.set(acc.homepagePath, {
    status: 302,
    redirectTo: `${fx.platform.baseUrl}${acc.homepagePath}/home`,
  });
  fx.platform.set(`${acc.homepagePath}/home`, profileReply(acc.accountUid));

  now.v = fx.START_MS + 30 * DAY_MS;
  await health.runDueProbes();
  assert.equal(health.repo.getRecord(acc.accountId).plan.lastVerdict, 'success');
});

test('155 跨域跳转保持不确定、不建故障', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const other = await fakePlatform(t);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  await disable(fx, acc.accountId);
  fx.platform.set(acc.homepagePath, {
    status: 302,
    redirectTo: `${other.baseUrl}${acc.homepagePath}`,
  });
  other.set(acc.homepagePath, profileReply(acc.accountUid));

  now.v = fx.START_MS + 30 * DAY_MS;
  await health.runDueProbes();
  const rec = health.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.lastVerdict, 'uncertain');
  assert.equal(rec.state, 'disabled');
  assert.equal(health.repo.getFaultState().faults.length, 0);
});
