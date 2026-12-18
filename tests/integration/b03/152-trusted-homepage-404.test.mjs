// 152（G-CAND-159）经可信核对的主页 404/410 才算本轮有效「仍未恢复」；
// 作品页/非主页目标的 404 不冒充主页 404（是否主页由请求目标给出，见本文件末例）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { classifyObservation } from '../../../src/server/account-health/probe-verdict.js';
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

test('152 可信主页 404/410 判仍未恢复，非主页 404 只判不确定', async (t) => {
  const fx = await m3Fixture(t);
  const gone = await seedAccount(fx, { platform: 'p', accountUid: 'uid-404' });
  const gone410 = await seedAccount(fx, { platform: 'y', accountUid: 'uid-410' });
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  for (const acc of [gone, gone410]) {
    await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });
  }
  fx.platform.set(gone.homepagePath, { status: 404, isHomepage: true });
  fx.platform.set(gone410.homepagePath, { status: 410, isHomepage: true });

  now.v = fx.START_MS + 30 * DAY_MS;
  await health.runDueProbes();
  assert.equal(health.repo.getRecord(gone.accountId).plan.lastVerdict, 'still_not_recovered');
  assert.equal(health.repo.countOpenFaults(gone.accountId, 'homepage_404'), 1);
  assert.equal(health.repo.getRecord(gone410.accountId).plan.lastVerdict, 'still_not_recovered');
  assert.equal(health.repo.countOpenFaults(gone410.accountId, 'homepage_404'), 1);
});

test('152 请求目标不是该账号主页时，404 不冒充主页 404（分类器入参即请求目标事实）', async () => {
  const baseUrl = 'http://fake.test';
  const expected = { platform: 'p', accountUid: 'uid-1', baseUrl, isHomepage: false };
  const obs = {
    ok: true,
    status: 404,
    finalUrl: `${baseUrl}/artworks/1`,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { accountUid: '', pageKind: '', requiresLogin: false },
    body: '',
  };
  const result = await classifyObservation(obs, expected);
  assert.equal(result.verdict, 'uncertain');
  assert.equal(result.reason, 'not_homepage_404');
});
