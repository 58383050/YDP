// 151（G-CAND-158）不确定结果每 7 天复检；有明确 Retry-After 时取它与 7 天的较大值。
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

async function disable(fx, accountId) {
  await call(fx.api, `/api/accounts/${accountId}/action`, { method: 'POST', body: { action: 'disable' } });
}

test('151 Retry-After 3600 秒不缩短 7 天复检节奏', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  await disable(fx, acc.accountId);
  fx.platform.set(acc.homepagePath, { status: 429, retryAfter: 3600 });

  now.v = fx.START_MS + 30 * DAY_MS;
  await health.runDueProbes();
  const rec = health.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.lastVerdict, 'uncertain');
  assert.equal(rec.plan.stage, 0);
  assert.equal(rec.plan.nextDueAt, now.v + 7 * DAY_MS, '取 7 天与 1 小时的较大值');
});

test('151 平台给出更长的 Retry-After 时按其排期', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  await disable(fx, acc.accountId);
  fx.platform.set(acc.homepagePath, { status: 429, retryAfter: 30 * 24 * 3600 });

  now.v = fx.START_MS + 30 * DAY_MS;
  await health.runDueProbes();
  const rec = health.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.lastVerdict, 'uncertain');
  assert.equal(rec.plan.nextDueAt, now.v + 30 * DAY_MS, '取 7 天与 30 天的较大值');
});
