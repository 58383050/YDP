// 145（G-CAND-152，原「待依赖」行）人工停用隐藏按钮与人工恢复可跑；自动探活重入与
// 1/2/4 月节奏覆盖到真实定时入口（createProbeScheduler.start → runDue）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { createProbeScheduler } from '../../../src/server/account-health/scheduler.js';
import { DAY_MS } from '../../../src/server/account-health/probe-plan.js';
import { m3Fixture, seedAccount, call } from '../account-health/_fixture.js';

const ROOT = new URL('../../../', import.meta.url);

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

test('145 停用后按钮隐藏、定时入口按 1/2/4 月触发、人工恢复只发一次变更', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  const disabled = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST',
    body: { action: 'disable' },
  });
  assert.equal(disabled.body.applied, true);
  // 按钮隐藏的数据面：账号健康状态为 disabled（SourceButtons.visibleAccounts 过滤它）
  assert.equal(health.repo.getRecord(acc.accountId).state, 'disabled');
  const sfc = fs.readFileSync(new URL('src/web/artist-panel/SourceButtons.vue', ROOT), 'utf8');
  assert.match(sfc, /v-for="item in visibleAccounts"/);
  assert.match(sfc, /filter\(\(v\) => v\.state !== 'disabled'\)/);

  // 真实定时入口：启动调度器即在第一个节点（停用后 30 天）补检
  const plan = health.repo.getRecord(acc.accountId).plan;
  assert.equal(plan.nextDueAt, fx.START_MS + 30 * DAY_MS);
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });
  now.v = plan.nextDueAt;
  const scheduler = createProbeScheduler({
    repo: health.repo,
    runner: health.runner,
    accountsOf: () => fx.identityRepo.listAllAccounts(),
    clock: () => now.v,
  });
  const { stop, first } = scheduler.start();
  t.after(stop);
  await first;
  assert.equal(fx.platform.requests.length, 1);
  assert.equal(health.repo.getRecord(acc.accountId).plan.stage, 1, '第二档 2 个月');
  now.v += 60 * DAY_MS;
  await scheduler.runDue();
  assert.equal(health.repo.getRecord(acc.accountId).plan.stage, 2, '第三档 4 个月');

  // 人工恢复：只发一次状态变更，无额外提示
  fx.setNow(now.v);
  const before = fx.published.length;
  const restored = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST',
    body: { action: 'normal' },
  });
  assert.equal(restored.body.applied, true);
  const added = fx.published.slice(before);
  assert.equal(added.length, 1, '只有一次面板变更，没有额外通知');
  assert.equal(added[0].detail.change, 'normal');
  assert.equal(health.repo.getRecord(acc.accountId).state, 'normal');

  now.v += 1;
  await scheduler.runDue();
  assert.equal(fx.platform.requests.length, 2, '人工恢复后旧停用轮询不再发请求');
});
