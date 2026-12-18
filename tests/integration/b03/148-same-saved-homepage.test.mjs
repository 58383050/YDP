// 148（G-CAND-155）停用账号主页探活只探「已保存身份」的同一账号真实主页：
// 请求地址由已保存的 platform+accountUid 经生产链构造，不探别的账号、不发明地址。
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

test('148 每个停用账号只探自己已保存身份的主页', async (t) => {
  const fx = await m3Fixture(t);
  const a = await seedAccount(fx, { platform: 'p', accountUid: 'uid-a' });
  const b = await seedAccount(fx, { platform: 'y', accountUid: 'uid-b' });
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  for (const acc of [a, b]) {
    const { status } = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
      method: 'POST',
      body: { action: 'disable' },
    });
    assert.equal(status, 200);
  }
  fx.platform.set(a.homepagePath, profileReply('uid-a'));
  fx.platform.set(b.homepagePath, profileReply('uid-b'));

  now.v = fx.START_MS + 30 * DAY_MS;
  const traces = await health.runDueProbes();
  assert.equal(traces.length, 2);
  assert.deepEqual(
    fx.platform.requests.map((r) => r.path).sort(),
    [a.homepagePath, b.homepagePath].sort(),
    '只请求两个已保存账号各自的主页，没有额外地址',
  );
  assert.equal(health.repo.getRecord(a.accountId).plan.lastVerdict, 'success');
  assert.equal(health.repo.getRecord(b.accountId).plan.lastVerdict, 'success');
});
