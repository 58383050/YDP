// 167（G-CAND-175）人工确认正常后的自动可用性检测暂停 24 小时（滚动，非 UTC+8 每日门控）。
// 保护门在 probe-runner 一处（autoCheckPaused）；调度器不会对人工正常账号发专门核验。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { m3Fixture, seedAccount, profileReply, call } from '../account-health/_fixture.js';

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

test('167 人工正常后 24 小时内不新发专门核验，到期只恢复资格', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  fx.platform.set(acc.homepagePath, profileReply(acc.accountUid));
  const restored = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST',
    body: { action: 'normal' },
  });
  assert.equal(restored.body.applied, true);

  now.v = fx.START_MS + HOUR;
  await health.runDueProbes();
  assert.equal(fx.platform.requests.length, 0, '调度器不探人工正常账号');

  const blocked = await health.runner.runProbe({ ...acc });
  assert.equal(blocked.skipped, 'cooldown', '24 小时保护门拦住专门核验');
  assert.equal(fx.platform.requests.length, 0);

  now.v = fx.START_MS + 23 * HOUR;
  assert.equal((await health.runner.runProbe({ ...acc })).skipped, 'cooldown');

  now.v = fx.START_MS + 25 * HOUR;
  const allowed = await health.runner.runProbe({ ...acc });
  assert.notEqual(allowed.skipped, 'cooldown', '到期只恢复资格');
  assert.equal(fx.platform.requests.length, 1, '显式调用才发一次，非到点强制探测');
});
