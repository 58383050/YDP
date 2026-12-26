// 167（G-CAND-175）人工确认正常后不新发专门核验（HTTP 黑盒契约）：
// 启动补检与 archived-review 均跳过 normal 账号，24h 到期不强制到点探测。
// （autoCheckPaused 内部 24h-1ms/24h 边界由 tests/unit/account-health/human-actions.test.js 与 probe-plan.test.js 覆盖。）
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan, profileReply, HOUR_MS,
} from './_probe-fixture.mjs';

test('167 人工正常后不新发专门核验，到期亦不强制到点探测', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv);
  upstream.set(acc.homepagePath, profileReply(acc.accountUid));

  const t0 = Date.now();
  const restored = await actAccount(srv, acc.accountId, 'normal');
  assert.equal(restored.applied, true);
  const rec0 = getRecord(srv.openDb(), acc.accountId);
  assert.equal(rec0.state, 'normal');
  assert.ok(rec0.plan.normalSince >= t0 - 1000 && rec0.plan.normalSince <= Date.now() + 1000);

  // 1 小时后：重启与 archived-review 均不发请求。
  patchPlan(srv.openDb(), acc.accountId, { normalSince: Date.now() - HOUR_MS, nextDueAt: Date.now() - 1000 });
  await srv.restart();
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.equal(upstream.requests.length, 0, '调度器不探人工正常账号');

  const r1 = await srv.request('POST', '/api/account-health/archived-review');
  assert.equal(r1.status, 200);
  const r2 = await srv.request('POST', `/api/accounts/${acc.accountId}/archived-review`);
  assert.equal(r2.status, 200);
  assert.equal(r2.body.checked, 0);
  assert.equal(upstream.requests.length, 0, '24 小时内 archived-review 不发请求');

  // 满 25 小时后：同样不强制到点探测，保持 normal。
  patchPlan(srv.openDb(), acc.accountId, { normalSince: Date.now() - 25 * HOUR_MS, nextDueAt: Date.now() - 1000 });
  await srv.restart();
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.equal(upstream.requests.length, 0, '到期不强制到点探测');
  assert.equal(getRecord(srv.openDb(), acc.accountId).state, 'normal');
});
