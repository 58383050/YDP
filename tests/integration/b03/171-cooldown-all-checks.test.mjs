// 171（G-CAND-179）人工正常后暂停同账号全部专门自动可用性核验，
// 不扩散到其他账号、不阻断其他账号的归档复查与例行探活（HTTP 黑盒契约）。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan, countOpenFaults,
  waitUntil, DAY_MS, HOUR_MS,
} from './_probe-fixture.mjs';

test('171 冷却期内归档复查与调度均不请求 normal 账号，且不牵连其他停用账号', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const paused = await seedAccount(srv, { platform: 'p', accountUid: 'uid-paused' });
  const other = await seedAccount(srv, { platform: 'y', accountUid: 'uid-other' });
  await actAccount(srv, paused.accountId, 'normal');
  await actAccount(srv, other.accountId, 'disable');
  upstream.set(paused.homepagePath, { status: 404, body: '<p>Page not found</p>' });
  upstream.set(other.homepagePath, { status: 404, body: '<p>Page not found</p>' });

  let db = srv.openDb();
  const now = Date.now();
  patchPlan(db, paused.accountId, { normalSince: now - HOUR_MS, nextDueAt: now - 1000 });

  // 归档批量复查只检查 other，不检查 paused。
  const review = await srv.request('POST', '/api/account-health/archived-review');
  assert.equal(review.status, 200);
  assert.deepEqual(review.body, { checked: 1, restored: 0 });
  assert.deepEqual(upstream.requests.map((r) => r.path), [other.homepagePath], '只查不受保护门约束的账号');
  assert.equal(countOpenFaults(db, paused.accountId, 'homepage_404'), 0, '冷却账号不建故障');

  // 到点重启触发例行探活：仍不请求 paused，other 正常推进并建故障。
  patchPlan(db, other.accountId, { disabledAt: now - 30 * DAY_MS, anchorAt: now - 30 * DAY_MS, nextDueAt: now - 1000 });
  await srv.restart();
  db = srv.openDb();
  await waitUntil(() => countOpenFaults(db, other.accountId, 'homepage_404') === 1, { message: '其他停用账号应正常建故障' });
  assert.deepEqual(
    upstream.requests.map((r) => r.path),
    [other.homepagePath, other.homepagePath],
    '冷却期内调度器也不新发专门核验',
  );
  assert.equal(countOpenFaults(db, paused.accountId, 'homepage_404'), 0);
  assert.equal(getRecord(db, paused.accountId).state, 'normal');
});
