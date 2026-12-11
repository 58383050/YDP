// 165（G-CAND-173）自动探活确认恢复后：按钮自动重新显示（state=active）、只关闭该次主页故障、
// 无额外提示（只有一次面板变更事件，不是通知或新待办）。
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

test('165 探活恢复：按钮重现、nextDueAt 归零、只关当次主页故障、只发一次变更', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });
  now.v = fx.START_MS + 30 * DAY_MS;
  await health.runDueProbes();
  assert.equal(health.repo.countOpenFaults(acc.accountId, 'homepage_404'), 1);

  fx.platform.set(acc.homepagePath, profileReply(acc.accountUid));
  now.v += 60 * DAY_MS;
  const before = fx.published.length;
  await health.runDueProbes();

  const rec = health.repo.getRecord(acc.accountId);
  assert.equal(rec.state, 'active', '隐藏按钮重新显示');
  assert.equal(rec.plan.nextDueAt, 0, '旧停用轮询结束');
  const added = fx.published.slice(before);
  assert.equal(added.length, 1, '只有一次状态变更事件，无额外提示');
  assert.equal(added[0].detail.change, 'success');
  const fault = health.repo.getFaultState().faults.find((f) => f.accountId === acc.accountId);
  assert.equal(fault.state, 'resolved', '只关闭该次主页故障');
});
