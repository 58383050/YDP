// seq 90 / G-CAND-96（F-02）：429 冷却结束后的重试属于同一轮；启动恢复标记不得在
// 同轮临时失败重排时丢失，恢复成功后下一次启动不再重复消费。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createStartupRefresh } from '../../../src/server/platform/refresh.js';
import { loginAndWait, setup } from './_refresh-helpers.js';

function refreshWith(env, overrides = {}) {
  return createStartupRefresh({
    db: env.db,
    login: env.login,
    authorization: env.authorization,
    clients: env.clients,
    pool: env.pool,
    governor: env.governor,
    backfill: env.backfill,
    records: env.records,
    publish: (detail) => env.facts.push({ at: Date.now(), detail }),
    journal: env.journal,
    ...overrides,
  });
}

test('90 429 冷却结束后同轮重试并完成核验，不结束本轮', async (t) => {
  const env = await setup(t, { illustIds: [1] });
  await loginAndWait(env.login);
  const originalRun = env.pool.run.bind(env.pool);
  let calls = 0;
  const waits = [];
  env.pool.run = async (task, fn) => {
    if (task.category !== 'catalog') return originalRun(task, fn);
    calls += 1;
    if (calls === 1) {
      return { ok: false, outcome: 'http_429', result: { retryAfter: '0.01' }, retryAfterMs: 10, port: 0, tried: [0] };
    }
    return originalRun(task, fn);
  };
  const refresh = refreshWith(env, { wait: async (ms) => { waits.push(ms); } });

  const summary = await refresh.startRound().done;
  assert.equal(calls, 2, '冷却后同轮重试一次');
  assert.equal(waits.length, 1, '重试前等待冷却到期');
  assert.ok(waits[0] > 0, '等待时长取自 Retry-After');
  assert.deepEqual(summary.completed.map((row) => row.accountUid), ['777']);
  assert.deepEqual(summary.pending, []);
  const pendingFacts = env.journal.read().filter((fact) => fact.type === 'refresh_check_pending');
  assert.equal(pendingFacts.length, 0, '冷却内重试不提前写未完成事实');
});

test('90 恢复账号同轮临时失败重排后仍保留恢复标记，成功后登记 recovered', async (t) => {
  const env = await setup(t, { illustIds: [1] });
  await loginAndWait(env.login);
  env.journal.append({
    type: 'refresh_check_pending',
    platform: 'P',
    accountUid: '777',
    reason: 'http_503',
  });
  const originalRun = env.pool.run.bind(env.pool);
  let calls = 0;
  env.pool.run = async (task, fn) => {
    if (task.category !== 'catalog') return originalRun(task, fn);
    calls += 1;
    if (calls === 1) return { ok: false, outcome: 'connection', result: null, port: 0, tried: [0] };
    return originalRun(task, fn);
  };
  const refresh = refreshWith(env);

  const summary = await refresh.startRound().done;
  assert.equal(calls, 2);
  assert.deepEqual(summary.completed.map((row) => row.accountUid), ['777']);
  const recovered = env.journal.read().filter((fact) => fact.type === 'refresh_check_recovered');
  assert.deepEqual(recovered.map((fact) => fact.accountUid), ['777']);

  const resumedBefore = env.facts.filter((fact) => fact.detail.type === 'refresh_recovery_resumed');
  assert.equal(resumedBefore.length, 1);
  await refresh.startRound().done;
  const resumedAfter = env.facts.filter((fact) => fact.detail.type === 'refresh_recovery_resumed');
  assert.equal(resumedAfter.length, 1, '已恢复事实不再进入下一轮恢复');
});
