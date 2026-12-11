// 156（G-CAND-163）官方最终 URL 的账号标识与正常主页结构共同核验：
// 最终 URL 指向他人账号、或页面不是正常主页结构，都不判成功。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { DAY_MS } from '../../../src/server/account-health/probe-plan.js';
import { m3Fixture, seedAccount, profileReply, call } from '../account-health/_fixture.js';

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

test('156 最终 URL 账号标识不符或主页结构不正常都不判成功', async (t) => {
  const fx = await m3Fixture(t);
  const wrongUid = await seedAccount(fx, { platform: 'p', accountUid: 'uid-mine' });
  const notProfile = await seedAccount(fx, { platform: 'y', accountUid: 'uid-login' });
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  for (const acc of [wrongUid, notProfile]) {
    await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });
  }
  // 200 但最终 URL 反解出的是他人账号标识
  fx.platform.set(wrongUid.homepagePath, {
    status: 302,
    redirectTo: `${fx.platform.baseUrl}/profile/p/someone-else`,
  });
  fx.platform.set('/profile/p/someone-else', profileReply('someone-else'));
  // 200 且账号头一致，但页面结构不是正常主页
  fx.platform.set(notProfile.homepagePath, profileReply('uid-login', { pageKind: 'login' }));

  now.v = fx.START_MS + 30 * DAY_MS;
  await health.runDueProbes();
  assert.equal(health.repo.getRecord(wrongUid.accountId).plan.lastVerdict, 'uncertain');
  assert.equal(health.repo.getRecord(notProfile.accountId).plan.lastVerdict, 'uncertain');
  assert.equal(health.repo.getFaultState().faults.length, 0);
});
