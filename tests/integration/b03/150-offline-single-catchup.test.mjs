// 150（G-CAND-157）离线错过多个探活日期后只补检一次，并以实际补检时点重排。
// 用「错过 30 天与 90 天两个节点」构造：一次调度只发一个请求，nextDueAt 由补检时刻起算。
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

test('150 错过 30/90 天两个节点：一次 runDue 只补检一次并按补检时点重排', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });

  now.v = fx.START_MS + 100 * DAY_MS; // 跨过 30 天与 90 天两个正式节点
  const traces = await health.runDueProbes();
  assert.equal(fx.platform.requests.length, 1, '不为每个过期节点各补发一次');
  assert.equal(traces[0].catchup, true, '本次是离线补检');
  const rec = health.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.stage, 2, '按停用以来总时长（100 天）落在第三档');
  assert.equal(rec.plan.anchorAt, now.v, '锚点＝实际补检时点');
  assert.equal(rec.plan.nextDueAt, now.v + 120 * DAY_MS, '下一次从补检时点起算 4 个月');
  assert.equal(rec.plan.disabledAt, fx.START_MS, '停用时刻是持久事实，不被补检改写');
});
