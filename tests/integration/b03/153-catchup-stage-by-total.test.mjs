// 153（G-CAND-160）长时间离线补检一次后，按「停用以来总时长」决定正式等待档位，
// 不从 30 天重启、不按已走档位重排。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan,
  waitUntil, assertNear, DAY_MS,
} from './_probe-fixture.mjs';

test('153 停用 240 天后补检一次：档位 3、下次 120 天', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv);
  await actAccount(srv, acc.accountId, 'disable');
  upstream.set(acc.homepagePath, { status: 404, body: '<p>Page not found</p>' });

  const now = Date.now();
  const disabledAt = now - 240 * DAY_MS;
  patchPlan(srv.openDb(), acc.accountId, {
    disabledAt,
    anchorAt: disabledAt,
    nextDueAt: disabledAt + 30 * DAY_MS,
  });

  await srv.restart();
  const db = srv.openDb();
  await waitUntil(() => getRecord(db, acc.accountId).plan.stage === 3, { message: '等待 240 天补检结算' });
  assert.equal(upstream.requests.length, 1);
  const rec = getRecord(db, acc.accountId);
  assert.equal(rec.plan.stage, 3, '跨过 30/90/210 后落在第 4 档');
  assertNear(rec.plan.nextDueAt, now + 120 * DAY_MS, 10_000);
  assert.ok(Math.abs(rec.plan.nextDueAt - (now + 30 * DAY_MS)) > 30 * DAY_MS, '不从 30 天重启');
  assertNear(rec.plan.anchorAt, now, 10_000);
});
