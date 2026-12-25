// 151（G-CAND-158）不确定结果每 7 天复检；有明确 Retry-After 时取它与 7 天的较大值。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan,
  waitUntil, assertNear, DAY_MS,
} from './_probe-fixture.mjs';

test('151 Retry-After 3600 秒不缩短 7 天复检节奏；30 天 Retry-After 按其排期', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const shortAcc = await seedAccount(srv, { platform: 'p', accountUid: 'uid-short-ra' });
  const longAcc = await seedAccount(srv, { platform: 'y', accountUid: 'uid-long-ra' });
  await actAccount(srv, shortAcc.accountId, 'disable');
  await actAccount(srv, longAcc.accountId, 'disable');

  upstream.set(shortAcc.homepagePath, { status: 429, retryAfter: 3600 });
  upstream.set(longAcc.homepagePath, { status: 429, retryAfter: 30 * 24 * 3600 });

  const now = Date.now();
  patchPlan(srv.openDb(), shortAcc.accountId, { disabledAt: now - 30 * DAY_MS, anchorAt: now - 30 * DAY_MS, nextDueAt: now - 1000 });
  patchPlan(srv.openDb(), longAcc.accountId, { disabledAt: now - 30 * DAY_MS, anchorAt: now - 30 * DAY_MS, nextDueAt: now - 1000 });

  await srv.restart();
  const db = srv.openDb();
  await waitUntil(
    () => getRecord(db, shortAcc.accountId).plan.lastVerdict === 'uncertain'
      && getRecord(db, longAcc.accountId).plan.lastVerdict === 'uncertain',
    { message: '等待两个 429 探活结算' },
  );

  const shortRec = getRecord(db, shortAcc.accountId);
  assert.equal(shortRec.plan.stage, 0);
  assertNear(shortRec.plan.nextDueAt, now + 7 * DAY_MS, 10_000, '取 7 天与 1 小时的较大值');

  const longRec = getRecord(db, longAcc.accountId);
  assert.equal(longRec.plan.stage, 0);
  assertNear(longRec.plan.nextDueAt, now + 30 * DAY_MS, 10_000, '取 7 天与 30 天的较大值');
});
