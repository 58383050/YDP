// 171（G-CAND-179）人工正常后的滚动 24 小时内暂停同账号全部专门自动可用性核验
// （主页探活与归档复查同一道门），不扩散到别的账号、不阻断其它账号的检查。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { m3Fixture, seedAccount, call } from '../account-health/_fixture.js';

const HOUR = 60 * 60 * 1000;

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

test('171 冷却期内归档复查同样不发请求，且不牵连其他账号', async (t) => {
  const fx = await m3Fixture(t);
  const paused = await seedAccount(fx, { platform: 'p', accountUid: 'uid-paused' });
  const other = await seedAccount(fx, { platform: 'y', accountUid: 'uid-other' });
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  await call(fx.api, `/api/accounts/${paused.accountId}/action`, { method: 'POST', body: { action: 'normal' } });
  await call(fx.api, `/api/accounts/${other.accountId}/action`, { method: 'POST', body: { action: 'disable' } });
  fx.platform.set(paused.homepagePath, { status: 404, isHomepage: true });
  fx.platform.set(other.homepagePath, { status: 404, isHomepage: true });

  now.v = fx.START_MS + HOUR;
  const review = await health.runner.checkArchivedAccounts(
    [
      { accountId: paused.accountId, platform: 'p', accountUid: 'uid-paused', lastCheckedAt: 0 },
      { accountId: other.accountId, platform: 'y', accountUid: 'uid-other', lastCheckedAt: 0 },
    ],
    { nowMs: now.v },
  );
  assert.deepEqual(review.traces, [
    { accountId: paused.accountId, verdict: 'cooldown' },
    { accountId: other.accountId, verdict: 'still_not_recovered' },
  ]);
  assert.deepEqual(fx.platform.requests.map((r) => r.path), [other.homepagePath], '只查不受保护门约束的账号');

  await health.runDueProbes();
  assert.equal(fx.platform.requests.length, 1, '冷却期内调度器也不新发专门核验');
  assert.equal(health.repo.getRecord(paused.accountId).state, 'normal');
});
