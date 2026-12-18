// 169（G-CAND-177）滚动 24 小时直接用电脑系统时间与持久保存的人工确认时间差判定，
// 不做额外时间校验、不引入校时：重启读回后仍按同一事实判，时钟前进即恢复资格。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountHealthRepository } from '../../../src/server/account-health/repository.js';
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

test('169 冷却按持久 normalSince 与系统时间差判：重启可读回、24 小时边界精确', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  fx.platform.set(acc.homepagePath, { status: 429 }); // 保持 normal 状态以持续观察保护门
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'normal' } });

  const persisted = createAccountHealthRepository(fx.db).getRecord(acc.accountId);
  assert.equal(persisted.plan.normalSince, fx.START_MS, '人工确认时刻是持久事实');

  now.v = fx.START_MS + 24 * HOUR - 1;
  assert.equal((await health.runner.runProbe({ ...acc })).skipped, 'cooldown');
  assert.equal(fx.platform.requests.length, 0);

  now.v = fx.START_MS + 24 * HOUR;
  const boundary = await health.runner.runProbe({ ...acc });
  assert.notEqual(boundary.skipped, 'cooldown', '满 24 小时即恢复资格');
  assert.equal(fx.platform.requests.length, 1);

  // 系统时间直接前进（跳跃）立即生效，不加额外校验/校时
  now.v = fx.START_MS + 100 * HOUR;
  const jumped = await health.runner.runProbe({ ...acc });
  assert.notEqual(jumped.skipped, 'cooldown');
  assert.equal(fx.platform.requests.length, 2);
  assert.equal(health.repo.getRecord(acc.accountId).state, 'normal', '暂停只影响核验资格');
});
