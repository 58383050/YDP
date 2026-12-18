// 153（G-CAND-160）长时间离线补检一次后，按「停用以来总时长」决定正式等待档位，
// 不从 30 天重启、不按已走档位重排。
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

test('153 停用 240 天后补检一次：档位 3、下次 120 天', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });

  now.v = fx.START_MS + 240 * DAY_MS;
  const traces = await health.runDueProbes();
  assert.equal(traces[0].catchup, true);
  assert.equal(fx.platform.requests.length, 1);
  const rec = health.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.stage, 3, '跨过 30/90/210 后落在第 4 档');
  assert.equal(rec.plan.nextDueAt, now.v + 120 * DAY_MS);
  assert.notEqual(rec.plan.nextDueAt, now.v + 30 * DAY_MS, '不从 30 天重启');
  assert.equal(rec.plan.anchorAt, now.v);
});
